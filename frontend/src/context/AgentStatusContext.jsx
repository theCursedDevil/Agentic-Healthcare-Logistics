import React, { createContext, useContext, useState, useEffect, useRef, useCallback } from 'react';
import { useAuth } from './AuthContext';

const AgentStatusContext = createContext(null);

export const AgentStatusProvider = ({ children }) => {
  const { user } = useAuth();
  const [agentStatus, setAgentStatus] = useState({
    triage: 'idle',
    travel: 'idle',
    accommodation: 'idle',
    scam_detector: 'idle',
    security: 'idle',
  });
  const [activeJob, setActiveJob] = useState(null);
  const [logs, setLogs] = useState([]);
  const wsRef = useRef(null);

  const addLog = useCallback((agent, message) => {
    setLogs(prev => [
      { agent, message, timestamp: new Date().toISOString() },
      ...prev.slice(0, 49), // keep last 50
    ]);
  }, []);

  const handleWsMessage = useCallback((msg) => {
    switch (msg.type) {
      case 'AGENT_STATUS':
        setAgentStatus(prev => ({ ...prev, [msg.agent]: msg.status }));
        addLog(msg.agent, msg.message || `${msg.agent} → ${msg.status}`);
        break;
      case 'JOB_START':
        setActiveJob(msg.jobId);
        addLog('orchestrator', `Job ${msg.jobId} started`);
        break;
      case 'JOB_COMPLETE':
        setActiveJob(null);
        addLog('orchestrator', `Job ${msg.jobId} completed`);
        break;
      default:
        break;
    }
  }, [addLog]);

  useEffect(() => {
    if (!user) return;

    // WebSocket connection to api-gateway
    const token = localStorage.getItem('hc_token');
    if (!token) return;
    const wsProto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsHost = window.location.port === '3000'
      ? `${window.location.hostname}:5000`
      : window.location.host;
    const wsBase = process.env.REACT_APP_WS_URL || `${wsProto}//${wsHost}/ws`;
    const ws = new WebSocket(`${wsBase}?token=${encodeURIComponent(token)}`);
    wsRef.current = ws;

    ws.onopen = () => {
      addLog('system', 'WebSocket connected — real-time agent feed active');
    };

    ws.onmessage = (e) => {
      try {
        const msg = JSON.parse(e.data);
        handleWsMessage(msg);
      } catch {}
    };

    ws.onclose = () => {
      addLog('system', 'WebSocket disconnected');
    };

    return () => ws.close();
  }, [user, addLog, handleWsMessage]);

  const sendMessage = (payload) => {
    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify(payload));
    }
  };

  return (
    <AgentStatusContext.Provider value={{ agentStatus, activeJob, logs, sendMessage }}>
      {children}
    </AgentStatusContext.Provider>
  );
};

export const useAgentStatus = () => {
  const ctx = useContext(AgentStatusContext);
  if (!ctx) throw new Error('useAgentStatus must be used within AgentStatusProvider');
  return ctx;
};
