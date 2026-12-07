"use client";
import { useState } from "react";
import TrackClient from "./TrackClient";

export default function TrackLookup() {
  const [number, setNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [go, setGo] = useState<{ number: string; phone: string } | null>(null);
  return (
    <div className="mt-6 space-y-6">
      <form className="card space-y-3 p-5" onSubmit={(e) => { e.preventDefault(); setGo({ number: number.trim(), phone: phone.trim() }); }}>
        <div><label className="label" htmlFor="t-n">Order number</label><input id="t-n" className="input uppercase" placeholder="ORD-20260101-AB12C" value={number} onChange={(e) => setNumber(e.target.value)} required /></div>
        <div><label className="label" htmlFor="t-p">Phone number</label><input id="t-p" className="input" inputMode="tel" value={phone} onChange={(e) => setPhone(e.target.value)} required /></div>
        <button className="btn-primary">Track order</button>
      </form>
      {go && <TrackClient key={go.number + go.phone} number={go.number} phone={go.phone} />}
    </div>
  );
}
