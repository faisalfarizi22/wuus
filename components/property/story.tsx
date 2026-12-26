"use client";
import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import {
  ArrowDown,
  ArrowUpRight,
  MoveRight,
  Map,
  Sun,
  Moon,
  Lightbulb,
  Sunset,
  Sunrise,
  Plus,
} from "lucide-react";
import { CloseTour, CopyLink } from "./actions";
import { BrandArtwork } from "../marketing/brand-artwork";
import { collection, tourUrl } from "./collection";
import { record } from "./events";
import s from "./property.module.css";

const chapters = [
  [0, 0.099, "Fasad"],
  [0.1, 0.15, "Teras"],
  [0.222, 0.326, "Ruang tamu"],
  [0.404, 0.477, "Kamar tidur"],
  [0.527, 0.577, "Dapur"],
  [0.6, 0.683, "Kamar mandi"],
  [0.722, 0.79, "Bagikan"],
] as const;
const stills = [0, 0.135, 0.28, 0.418, 0.54, 0.64, 0.749];
const clamp = (x: number) => Math.min(1, Math.max(0, x));
const time = ["Pagi", "Siang", "Sore", "Malam"];
const home = collection.find((item) => item.project === "rumah" && item.slug === "72")!;

export function Story({ children }: { children: ReactNode }) {
  const frame = useRef<HTMLIFrameElement>(null),
    story = useRef<HTMLElement>(null),
    tail = useRef<HTMLDivElement>(null),
    stage = useRef<HTMLDivElement>(null);
  const [scene, select] = useState(0),
    [explore, enter] = useState(false),
    [failed, fail] = useState(false);
  const [sitting, sit] = useState(false),
    [open, toggle] = useState(false),
    [day, light] = useState(3),
    [lamps, lit] = useState(true);
  const [second, bed] = useState(false);
  const [ready, loaded] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const pending = useRef("");
  const anchor = useRef("");
  const climb = useRef(0);
  function send(action: string, value?: number | boolean) {
    frame.current?.contentWindow?.postMessage({ action, value }, location.origin);
  }
  function start(action: string) {
    anchor.current = document.activeElement?.textContent || "";
    if (!ready) {
      setWaiting(true);
      pending.current = action;
      return;
    }
    enter(true);
    send(action);
  }
  const close = useCallback(() => {
    enter(false);
    send("story");
    requestAnimationFrame(() =>
      Array.from(stage.current?.querySelectorAll("button") || [])
        .find((el) => el.textContent === anchor.current)
        ?.focus({ preventScroll: true }),
    );
  }, []);
  useEffect(() => {
    if (!explore) return;
    const root = document.documentElement,
      old = root.style.overflow;
    root.style.overflow = "hidden";
    frame.current?.focus();
    return () => {
      root.style.overflow = old;
    };
  }, [explore]);
  useEffect(() => {
    function receive({ origin, source, data }: MessageEvent) {
      if (origin !== location.origin || source !== frame.current?.contentWindow || !data) return;
      if (data.tour === "start") record("tur_dimulai", "penawaran", data.mode);
      if (data.tour === "exit") close();
      if (data.tour === "error") {
        pending.current = "";
        setWaiting(false);
        fail(true);
        enter(false);
        send("story");
      }
      if (data.tour === "ready") {
        setWaiting(false);
        loaded(true);
        fail(false);
        resize();
        if (pending.current) {
          enter(true);
          send(pending.current);
          pending.current = "";
        }
      }
      if (data.tour === "settings") {
        light(data.day);
        lit(data.lights);
        toggle(data.windowOpen);
      }
    }
    const reduce = matchMedia("(prefers-reduced-motion: reduce)");
    const root = document.documentElement,
      section = story.current!,
      layer = stage.current!,
      closing = document.getElementById("kontak")!,
      runway = tail.current!;
    const ease = (amount: number) => amount * amount * (3 - 2 * amount);
    const before = root.style.overscrollBehaviorY;
    root.style.overscrollBehaviorY = "none";
    let raf = 0,
      target = 0,
      shown = 0,
      previous = -1,
      last = performance.now(),
      lock = 0;
    function paint(now: number) {
      raf = 0;
      const dt = Math.max(1, Math.min(60, now - last));
      last = now;
      const reduced = reduce.matches;
      if (reduced || Math.abs(target - shown) < 0.00015 || Math.abs(target - shown) > 0.2) shown = target;
      else shown += (target - shown) * (1 - Math.exp(-dt / 68));
      const i = chapters.findIndex(([a, b]) => shown >= a && shown < b);
      const idx =
        shown > 0.895
          ? 0
          : reduced
            ? Math.max(
                0,
                stills.reduce((acc, p, i) => (shown >= p - 0.028 ? i : acc), 0),
              )
            : i;
      select(idx);
      bed(shown > 0.442);
      if (idx !== 2 || Math.abs(shown - previous) > 0.00001) sit(false);
      const point = reduced ? (idx === 3 && shown > 0.44 ? 0.458 : stills[idx]) : shown;
      if (point !== previous) {
        send("progress", point);
        previous = point;
      }
      const fade = 0.32 + 0.68 * clamp(Math.abs(shown - 0.715) / 0.023);
      layer.style.setProperty("--fade", String(reduced ? 1 : fade));
      layer.style.setProperty("--card", String(clamp((shown - 0.709) / 0.03) * clamp((0.95 - shown) / 0.16)));
      layer.style.setProperty(
        "--intro",
        String(shown > 0.79 ? clamp((shown - 0.9) / 0.07) : clamp((0.099 - shown) / 0.055)),
      );
      layer.style.setProperty("--step", String(shown > 0.79 ? 0 : shown / 0.78));
      layer.dataset.scene = String(idx);
      if (shown !== target) raf = requestAnimationFrame(paint);
    }
    function update() {
      const max = root.scrollHeight - innerHeight;
      const remaining = Math.max(0, max - scrollY);
      const length = runway.offsetHeight;
      const reveal = length ? clamp(1 - remaining / length) : 0;
      // Measure the untransformed footer so its text never reflows as the panel grows.
      const entered = (closing.offsetHeight + length - remaining) / innerHeight;
      const inset = 1 - ease(clamp((entered - 0.18) / 0.82));
      closing.style.setProperty("--inset", String(inset));
      closing.style.setProperty("--hold", `${Math.max(0, length - remaining)}px`);
      closing.style.setProperty("--copy", String(1 - ease(clamp((reveal - 0.06) / 0.3))));
      closing.style.setProperty("--panel", String(1 - ease(clamp((reveal - 0.25) / 0.65))));
      closing.inert = reveal > 0.38 && !closing.contains(document.activeElement);
      const end = scrollY >= max - 1 && max > 0;
      const focused = document.activeElement?.matches(
        "a:focus-visible,button:focus-visible,input,textarea,iframe,summary:focus-visible",
      );
      if (!reduce.matches && end && !focused && root.style.overflow !== "hidden") {
        lock = performance.now() + 260;
        history.replaceState(history.state, "", location.pathname + location.search);
        window.scrollTo({ top: 0, behavior: "instant" });
        shown = target = 0;
        closing.inert = false;
      } else {
        const progress = (scrollY / Math.max(1, section.offsetHeight - innerHeight)) * 0.78;
        // Reset the same canvas to the wide hero while the opaque panel still covers it.
        target = reveal > 0 ? 1 : Math.min(0.786, Math.max(progress, 0));
        if (reveal > 0) shown = target;
        if (scrollY > 0 && progress > 0.79) pending.current = "";
      }
      layer.inert = target >= 0.786 && reveal < 0.9;
      if (!raf) raf = requestAnimationFrame(paint);
    }
    function wheel(e: WheelEvent) {
      interrupt();
      if (performance.now() < lock && e.cancelable && !e.ctrlKey) {
        e.preventDefault();
        lock = performance.now() + 135;
      }
    }
    function key(e: KeyboardEvent) {
      interrupt();
      if (e.key === "End" && !root.style.overflow) {
        e.preventDefault();
        document.getElementById("kontak")?.scrollIntoView({ block: "end", behavior: "instant" });
      }
    }
    function resize() {
      previous = -1;
      update();
    }
    function interrupt() {
      cancelAnimationFrame(climb.current);
    }
    const layout = new ResizeObserver(update);
    layout.observe(document.body);
    addEventListener("resize", resize);
    addEventListener("scroll", update);
    addEventListener("message", receive);
    addEventListener("wheel", wheel, { passive: false });
    addEventListener("keydown", key);
    addEventListener("pointerdown", interrupt, true);
    addEventListener("touchstart", interrupt, { passive: true });
    reduce.addEventListener("change", resize);
    update();
    send("status");
    return () => {
      interrupt();
      cancelAnimationFrame(raf);
      layout.disconnect();
      removeEventListener("resize", resize);
      removeEventListener("scroll", update);
      removeEventListener("message", receive);
      removeEventListener("wheel", wheel);
      removeEventListener("keydown", key);
      removeEventListener("pointerdown", interrupt, true);
      removeEventListener("touchstart", interrupt);
      reduce.removeEventListener("change", resize);
      root.style.overscrollBehaviorY = before;
    };
  }, [close]);
  function to(p: number) {
    const distance = story.current!.offsetHeight - innerHeight;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const top = (p * distance) / 0.78;
    cancelAnimationFrame(climb.current);
    // Slow down the two turns and staircase. Any manual input takes over.
    if (!reduced && scene === 2 && p === stills[3]) {
      const start = performance.now();
      const from = window.scrollY;
      function step(now: number) {
        const u = clamp((now - start) / 4200);
        const progress = u * u * (3 - 2 * u);
        window.scrollTo({ top: from + (top - from) * progress, behavior: "instant" });
        if (u < 1) climb.current = requestAnimationFrame(step);
      }
      climb.current = requestAnimationFrame(step);
      return;
    }
    window.scrollTo({ top, behavior: reduced ? "instant" : "smooth" });
  }
  return (
    <main id="main" className={s.story}>
      <section ref={story} aria-label={"Tur " + home.name} className={s.track}>
        <div ref={stage} className={s.stage} data-explore={explore}>
          <div className={s.lens}>
            <picture className={s.poster} data-hidden={ready || failed}>
              <source media="(max-aspect-ratio: 984/1000)" srcSet="/tours/fasad-malam-ponsel.webp" />
              <Image src="/tours/fasad-malam.webp" alt="" fill unoptimized loading="eager" fetchPriority="high" />
            </picture>
            <iframe
              ref={frame}
              inert={!explore}
              title={"Tur interaktif " + home.name}
              allowFullScreen
              src="/tours/index.html?type=72&mode=story"
            />
          </div>
          {explore && <CloseTour close={close} />}
          {!explore && (
            <>
              <nav className={s.srNav} aria-label="Pilih bagian tur">
                {chapters.map(([, , label], index) => (
                  <button key={label} onClick={() => to(stills[index])}>
                    {label}
                  </button>
                ))}
              </nav>
              <header className={s.header}>
                <Link href="/" className={s.wordmark} aria-label="Beranda WUUS">
                  <BrandArtwork />
                </Link>
                <nav>
                  <a href="/properti-3d/katalog">Katalog</a>
                  <a
                    href="#harga"
                    onClick={(e) => {
                      e.preventDefault();
                      document.getElementById("harga")?.scrollIntoView({ behavior: "instant" });
                    }}
                  >
                    Harga
                  </a>
                  <a
                    href="#kontak"
                    onClick={(e) => {
                      e.preventDefault();
                      document
                        .getElementById("kontak")
                        ?.scrollIntoView({ block: "start", behavior: "instant" });
                    }}
                  >
                    Konsultasi <ArrowUpRight size={16} />
                  </a>
                </nav>
              </header>
              {scene === 0 && (
                <>
                  <div className={s.hero}>
                    <p className={s.eyebrow}>Contoh desain · {home.name}</p>
                    <h1>
                      Jelajahi <em>rumah</em>
                      <br />
                      dalam 3D
                    </h1>
                    <p role="status">{waiting ? "Menyiapkan tur 3D…" : !ready && !failed
                      ? home.area + ", 2 lantai. Harga sesuai denah. Tur satu lantai hingga 36 m² mulai Rp999.000."
                      : "Ajak calon pembeli menjelajahi rumah lewat tur 3D, langsung dari ponsel."}</p>
                    {failed ? (
                      <a className={s.gold} href={tourUrl(home)}>
                        Buka galeri rumah
                      </a>
                    ) : (
                      <div className={s.buttons}>
                        <button className={s.gold} onClick={() => start("enter")}>
                          Jelajahi rumah
                        </button>
                        <button onClick={() => start("tour")}>
                          Tur 1 menit
                        </button>
                      </div>
                    )}
                  </div>
                  {!failed && (
                    <button
                      className={s.knock}
                      aria-label="Masuk lewat pintu depan"
                      onClick={() => start("enter")}
                    >
                      <Plus size={20} />
                    </button>
                  )}
                  <button className={s.down} onClick={() => to(0.26)}>
                    <ArrowDown size={18} />
                    Gulir untuk masuk
                  </button>
                </>
              )}
              {scene > 0 && scene < 6 && (
                <div key={scene} className={s.caption}>
                  <p className={s.eyebrow}>{chapters[scene][2]}</p>
                  {failed && scene > 1 && scene !== 3 && <h2>{chapters[scene][2]}</h2>}
                  {scene === 1 && <h2>Pintu terbuka saat Anda mendekat.</h2>}
                  {!failed && scene === 2 && (
                    <>
                      <h2>Lihat ruang tamu dari sofa.</h2>
                      <div className={`${s.buttons} ${s.living}`}>
                        <button
                          onClick={() => {
                            send("seat", !sitting);
                            sit(!sitting);
                          }}
                        >
                          {sitting ? "Berdiri" : "Duduk di sofa"}
                        </button>
                        <button
                          onClick={() => {
                            send("window", !open);
                            toggle(!open);
                          }}
                        >
                          {open ? "Tutup" : "Buka"} jendela
                        </button>
                        <button className={s.gold} onClick={() => to(stills[3])}>
                          Naik ke lantai 2 <ArrowUpRight size={16} />
                        </button>
                      </div>
                    </>
                  )}
                  {scene === 3 && (
                    <>
                      <h2>{second ? "Kamar kedua" : "Kamar utama dengan balkon"}</h2>
                      <div className={s.buttons}>
                        <button onClick={() => to(second ? 0.419 : 0.457)}>
                          {second ? "Kamar utama" : "Kamar kedua"}
                          <MoveRight size={16} />
                        </button>
                        {failed || second ? (
                          <Link href="/properti-3d/katalog">Bandingkan tipe</Link>
                        ) : (
                          <button className={s.gold} onClick={() => start("balcony")}>
                            Ke balkon <ArrowUpRight size={16} />
                          </button>
                        )}
                      </div>
                    </>
                  )}
                  {!failed && scene === 4 && (
                    <>
                      <h2>Pilih waktu untuk melihat cahaya di dapur.</h2>
                      <div className={s.times}>
                        {[Sunrise, Sun, Sunset, Moon].map((Icon, i) => (
                          <button
                            key={i}
                            aria-label={time[i]}
                            aria-pressed={day === i}
                            onClick={() => {
                              send("time", i);
                              light(i);
                            }}
                          >
                            <Icon size={18} />
                            {time[i]}
                          </button>
                        ))}
                        <button
                          aria-label="Lampu"
                          aria-pressed={lamps}
                          onClick={() => {
                            send("lights", !lamps);
                            lit(!lamps);
                          }}
                        >
                          <Lightbulb size={17} />
                        </button>
                      </div>
                    </>
                  )}
                  {!failed && scene === 5 && (
                    <>
                      <h2>Kamar mandi di sisi dapur.</h2>
                      <button className={s.gold} onClick={() => start("plan")}>
                        <Map size={18} /> Buka denah
                      </button>
                    </>
                  )}
                </div>
              )}
              {scene === 6 && (
                <div className={s.share}>
                  <p className={s.eyebrow}>Contoh desain</p>
                  <h2>Bagikan tur {home.name}</h2>
                  <p>Salin tautannya untuk dikirim lewat WhatsApp.</p>
                  <div className={s.buttons}>
                    <CopyLink item={home} />
                    <a href="/properti-3d/katalog">
                      Lihat katalog <ArrowUpRight size={16} />
                    </a>
                  </div>
                  <a className={s.phone} aria-label={"Buka tur " + home.name} href={tourUrl(home)} />
                </div>
              )}
              {scene > 0 && scene !== 6 && (
                <div className={s.tag}>
                  <span>Contoh desain</span>{home.name} · {home.area} · 2 lantai
                </div>
              )}
              {scene !== 0 && !ready && !failed && (
                <span className={s.loading} role="status">
                  Menyiapkan tur…
                </span>
              )}
              {failed && (
                <button
                  className={s.tryAgain}
                  onClick={() => frame.current?.contentWindow?.location.reload()}
                >
                  Coba muat ulang tur
                </button>
              )}
              <div className={s.progress} />
            </>
          )}
        </div>
      </section>
      {children}
      <div className={s.tail} ref={tail} aria-hidden="true" />
    </main>
  );
}
