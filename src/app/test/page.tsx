"use client";

import { useEffect } from "react";
import { supabase } from "@/lib/supabase/client";

export default function TestPage() {
  useEffect(() => {
    async function test() {
      const { data } = await supabase.auth.getSession();
      console.log(data);
    }

    test();
  }, []);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <h1>Supabase Connected ✅</h1>
    </div>
  );
}