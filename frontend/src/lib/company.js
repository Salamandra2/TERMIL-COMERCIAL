import { useEffect, useState } from "react";
import { api } from "./api";

export const COMPANY_DEFAULTS = {
  company_name: "TERMIL COMERCIAL",
  address: "Rua Direita do Cazenga, Luanda",
  nif: "5417098765",
  phone: "+244 923 000 000",
  logo: null,
  footer: "Documento processado por programa validado — Regime Geral de IVA (14%)",
  thank_you: "Obrigado pela sua preferência!",
};

let cache = null;
let inflight = null;

export async function fetchCompany() {
  if (cache) return cache;
  if (!inflight) {
    inflight = api
      .get("/settings/company")
      .then(({ data }) => {
        cache = { ...COMPANY_DEFAULTS, ...data };
        return cache;
      })
      .catch(() => COMPANY_DEFAULTS)
      .finally(() => {
        inflight = null;
      });
  }
  return inflight;
}

export function useCompany() {
  const [company, setCompany] = useState(cache || COMPANY_DEFAULTS);
  useEffect(() => {
    let alive = true;
    fetchCompany().then((c) => alive && setCompany(c));
    return () => {
      alive = false;
    };
  }, []);
  return company;
}
