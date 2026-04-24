import React, { createContext, useContext, useState, useEffect } from "react";
import { useAuth } from "./AuthContext";

const PatientContext = createContext(null);

export const PatientProvider = ({ children }) => {
  const { user, api } = useAuth();
  const [profile, setProfile]         = useState(null);
  const [itineraries, setItineraries] = useState([]);
  const [activePasses, setPasses]     = useState([]);
  const [stats, setStats]             = useState({ itineraries: 0, fastPasses: 0, journeysCompleted: 0 });
  const [loading, setLoading]         = useState(true);

  useEffect(() => {
    if (!user) { setLoading(false); return; }
    loadAll();
  }, [user]);

  async function loadAll() {
    setLoading(true);
    try {
      const [statsRes, itinRes, passRes] = await Promise.allSettled([
        api.get("/patients/stats"),
        api.get("/itineraries?limit=10"),
        api.get("/fastpass"),
      ]);
      if (statsRes.status === "fulfilled") setStats(statsRes.value.data);
      if (itinRes.status  === "fulfilled") setItineraries(itinRes.value.data.itineraries ?? []);
      if (passRes.status  === "fulfilled") setPasses(passRes.value.data.passes ?? []);
    } catch {}
    finally { setLoading(false); }
  }

  const refreshItineraries = async () => {
    try {
      const { data } = await api.get("/itineraries?limit=10");
      setItineraries(data.itineraries ?? []);
    } catch {}
  };

  const refreshPasses = async () => {
    try {
      const { data } = await api.get("/fastpass");
      setPasses(data.passes ?? []);
    } catch {}
  };

  return (
    <PatientContext.Provider value={{
      profile, itineraries, activePasses, stats, loading,
      refreshItineraries, refreshPasses, reloadAll: loadAll,
    }}>
      {children}
    </PatientContext.Provider>
  );
};

export const usePatient = () => {
  const ctx = useContext(PatientContext);
  if (!ctx) throw new Error("usePatient must be used within PatientProvider");
  return ctx;
};
