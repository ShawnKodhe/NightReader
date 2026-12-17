import React, { useEffect, useState } from "react";
import { Navigate } from "react-router-dom";
import { api } from "@/lib/api";
import { supabaseConfigured } from "@/lib/supabaseClient";
import Welcome from "@/pages/Welcome";

export default function EntryRoute() {
  const [state, setState] = useState("checking");
  useEffect(() => {
    let live = true;
    if (!supabaseConfigured) {
      setState("welcome");
      return;
    }
    api.auth.getSession().then((session) => {
      if (live) setState(session ? "library" : "welcome");
    }).catch(() => {
      if (live) setState("welcome");
    });
    return () => { live = false; };
  }, []);

  if (state === "checking") return null;
  if (state === "library") return <Navigate to="/library" replace />;
  return <Welcome />;
}
