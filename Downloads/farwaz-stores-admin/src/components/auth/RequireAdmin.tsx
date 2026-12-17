
import { useEffect, useState } from "react";
import { Navigate, Outlet, useLocation } from "react-router-dom";
import { supabase } from "../../lib/supabase";

export default function RequireAdmin() {
  const [status, setStatus] = useState<
    "loading" | "allowed" | "denied"
  >("loading");

  const location = useLocation();

  useEffect(() => {
    let active = true;

    async function verifyAdmin() {
      try {
        const { data: sessionData, error: sessionError } =
          await supabase.auth.getSession();

        if (sessionError || !sessionData.session) {
          if (active) setStatus("denied");
          return;
        }

        const { data: admin, error } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", sessionData.session.user.id)
          .maybeSingle();

        if (!active) return;

        if (error || !admin) {
          setStatus("denied");
          return;
        }

        setStatus("allowed");
      } catch {
        if (active) setStatus("denied");
      }
    }

    void verifyAdmin();

    return () => {
      active = false;
    };
  }, []);

  if (status === "loading") {
    return <main className="login">Verifying admin access...</main>;
  }

  if (status === "denied") {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}
