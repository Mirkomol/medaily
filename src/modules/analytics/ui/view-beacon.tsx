"use client";

import { useEffect } from "react";

/** Post ochilganini bildiradi. Cookie yöq, brauzerda hech narsa saqlanmaydi. */
export function ViewBeacon({ translationId }: { translationId: number }) {
  useEffect(() => {
    // Ba'zi brauzer va kengaytmalar uni öchirib qöyadi: post baribir ochilsin.
    navigator.sendBeacon?.(`/api/views/${translationId}`);
  }, [translationId]);
  return null;
}
