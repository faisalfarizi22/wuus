"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FileCheck2, KeyRound, MonitorCheck, ShieldCheck } from "lucide-react";
import { fairExitRules, scopeComparisonRows } from "@/lib/umkm-offers";
import a from "./studio-audit.module.css";

const exitIcons = [KeyRound, ShieldCheck, MonitorCheck, FileCheck2];

export function RulesTabs() {
  const [tab, setTab] = useState<"scope" | "rights">("scope");

  return (
    <section id="scope" className={a.rulesSection} aria-labelledby="scope-title">
      <div className={a.rulesHeader}>
        <div>
          <p className={a.rulesEyebrow}>Aturan Main Layanan Kelola</p>
          <h2 id="scope-title">Jelas batas perawatannya.<br />Aman hak kepemilikannya.</h2>
        </div>
        <div className={a.rulesTabs} role="tablist" aria-label="Pilih detail aturan layanan">
          <button
            type="button"
            role="tab"
            aria-selected={tab === "scope"}
            onClick={() => setTab("scope")}
          >
            Kelola vs Tambah Fitur
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === "rights"}
            onClick={() => setTab("rights")}
          >
            Domain &amp; Cara Berhenti
          </button>
        </div>
      </div>

      {tab === "scope" ? (
        <div role="tabpanel" aria-label="Perbandingan cakupan Kelola dan Tambah Fitur">
          <div className={a.scopeTableWrap}>
            <table className={a.scopeTable}>
              <caption className="sr-only">Perbandingan cakupan paket Kelola WUUS dengan pekerjaan tambah fitur</caption>
              <thead>
                <tr>
                  <th scope="col">Bagian</th>
                  <th scope="col">Masuk Paket Kelola (Rp0 Tambahan)</th>
                  <th scope="col">Tambah Fitur Terpisah</th>
                </tr>
              </thead>
              <tbody>
                {scopeComparisonRows.map((row) => (
                  <tr key={row.category}>
                    <th scope="row">{row.category}</th>
                    <td>{row.care}</td>
                    <td>{row.extra}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className={a.scopeNote}>
            Tambah halaman baru mulai Rp250.000/halaman dan hanya dikerjakan setelah rincian disetujui tertulis.{" "}
            <Link href="/syarat-ketentuan">Baca Syarat &amp; Ketentuan lengkap <ArrowUpRight size={14} aria-hidden="true" /></Link>
          </p>
        </div>
      ) : (
        <div role="tabpanel" aria-label="Hak domain dan ketentuan berhenti" className={a.rightsGrid}>
          {fairExitRules.items.map((item, idx) => {
            const Icon = exitIcons[idx % exitIcons.length];
            return (
              <article key={item.label} className={a.rightCard}>
                <Icon size={20} aria-hidden="true" />
                <h3>{item.label}</h3>
                <p>{item.detail}</p>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
