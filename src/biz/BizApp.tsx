import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Route, Routes, useParams } from "react-router-dom";
import "./biz.css";
import { biz, getToken, setToken, type Me } from "./api";
import { Spinner, Toast, useToast } from "./ui";
import Join from "./screens/Join";
import Home from "./screens/Home";
import { NewTrip, TripPage, TripsList, Certificate } from "./screens/Trips";
import Expenses from "./screens/Expenses";
import ClaimFlow from "./screens/Claim";
import Help from "./screens/Help";
import Private from "./screens/Private";

type Ctx = { me: Me; reload: () => Promise<void>; logout: () => void; toast: (s: string) => void };
const BizCtx = createContext<Ctx | null>(null);
export const useBiz = () => useContext(BizCtx)!;

/** PWA head tags only while the app is open (the rest of the site keeps its own). */
export function usePwaHead(title: string, manifest: string) {
  useEffect(() => {
    const prevTitle = document.title;
    document.title = title;
    const add = (tag: string, attrs: Record<string, string>) => {
      const el = document.createElement(tag);
      Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
      el.setAttribute("data-tsb", "1");
      document.head.appendChild(el);
    };
    add("link", { rel: "manifest", href: manifest });
    add("meta", { name: "theme-color", content: "#000144" });
    add("meta", { name: "apple-mobile-web-app-capable", content: "yes" });
    add("meta", { name: "apple-mobile-web-app-title", content: "TravelSure" });
    add("link", { rel: "apple-touch-icon", href: "/tsb-apple-180.png" });
    return () => {
      document.title = prevTitle;
      document.querySelectorAll("[data-tsb]").forEach((e) => e.remove());
    };
  }, [title, manifest]);
}

function Gate() {
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<"loading" | "out" | "in">(getToken() ? "loading" : "out");
  const [toastText, toast] = useToast();

  const reload = useCallback(async () => {
    try {
      const m = await biz.get<Me>("/me");
      setMe(m);
      setState("in");
    } catch {
      if (!getToken()) setState("out");
    }
  }, []);

  useEffect(() => {
    if (state === "loading") reload();
  }, [state, reload]);

  useEffect(() => {
    const h = (e: Event) => {
      if ((e as CustomEvent).detail === "app") {
        setMe(null);
        setState("out");
      }
    };
    window.addEventListener("tsb-logout", h);
    return () => window.removeEventListener("tsb-logout", h);
  }, []);

  const logout = useCallback(() => {
    biz.post("/auth/logout").catch(() => undefined);
    setToken(null);
    setMe(null);
    setState("out");
  }, []);

  if (state === "loading") return <div className="tsb"><Spinner /></div>;
  if (state === "out" || !me)
    return <JoinRoute onIn={(t) => { setToken(t); setState("loading"); }} />;

  return (
    <BizCtx.Provider value={{ me, reload, logout, toast }}>
      <div className="tsb">
        <Routes>
          <Route index element={<Home />} />
          <Route path="trips" element={<TripsList />} />
          <Route path="trip/:id" element={<TripPage />} />
          <Route path="new-trip" element={<NewTrip />} />
          <Route path="certificate/:id?" element={<Certificate />} />
          <Route path="expenses" element={<Expenses />} />
          <Route path="claim" element={<ClaimFlow />} />
          <Route path="help" element={<Help />} />
          <Route path="me" element={<Private />} />
          <Route path=":slug" element={<Home />} />
        </Routes>
        <Toast text={toastText} />
      </div>
    </BizCtx.Provider>
  );
}

/** travelsure.co.il/biz/{company} fills the company code by itself. */
function JoinRoute({ onIn }: { onIn: (token: string) => void }) {
  return (
    <Routes>
      <Route path=":slug" element={<JoinWithSlug onIn={onIn} />} />
      <Route path="*" element={<Join onIn={onIn} />} />
    </Routes>
  );
}
function JoinWithSlug({ onIn }: { onIn: (token: string) => void }) {
  const { slug } = useParams();
  return <Join onIn={onIn} slug={slug} />;
}

export default function BizApp() {
  usePwaHead("TravelSure Business", "/tsb-manifest.webmanifest");
  return (
    <div className="tsb-page">
      <Gate />
    </div>
  );
}
