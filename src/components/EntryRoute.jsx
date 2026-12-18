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
    const timeout = setTimeout(() => {
      if (live) setState("welcome");
    }, 5000);
    api.auth.getSession().then((session) => {
      if (live) setState(session ? "library" : "welcome");
    }).catch(() => {
      if (live) setState("welcome");
    }).finally(() => {
      clearTimeout(timeout);
    });
    return () => { live = false; clearTimeout(timeout); };
  }, []);

  if (state === "checking") {
    return (
      <div className="fixed inset-0 flex items-center justify-center bg-[#12100c]">
        <div className="w-8 h-8 border-4 border-amber-200/20 border-t-amber-200/80 rounded-full animate-spin" />
      </div>
    );
  }
  if (state === "library") return <Navigate to="/library" replace />;
  return <Welcome />;
}
