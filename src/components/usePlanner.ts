import { useCallback, useEffect, useRef, useState } from "react";
import type { City, Forecast, Plan, PlanInput } from "@/src/domain/types";
import { delhiSampleInput } from "@/src/fixtures/delhi-sample";
import { buildPresetInput, cloneInput, formatCityName } from "./aqi";
import {
  errorMessage,
  fetchCityForecast,
  parsePlanResponse,
  unavailableForecast,
} from "./forecastClient";
import { dateLiveRoutines } from "./livePlanningDate";

import { planResponseError } from "./planResponseError";

export function usePlanner() {
  const [input, setInput] = useState<PlanInput>(() =>
    dateLiveRoutines(cloneInput(delhiSampleInput)),
  );
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [generation, setGeneration] = useState<"ai" | "rules" | null>(null);
  const [lastGeneratedInput, setLastGeneratedInput] =
    useState<PlanInput | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const [isLoadingForecast, setIsLoadingForecast] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [printView, setPrintView] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const forecastSeqRef = useRef(0);
  const forecastAbortRef = useRef<AbortController | null>(null);
  const planSeqRef = useRef(0);
  const planAbortRef = useRef<AbortController | null>(null);
  const editSeqRef = useRef(0);

  const settleForecast = useCallback((city: City, signal?: AbortSignal) => {
    const seq = ++forecastSeqRef.current;
    forecastAbortRef.current?.abort();
    const controller = new AbortController();
    forecastAbortRef.current = controller;
    signal?.addEventListener("abort", () => controller.abort(), { once: true });
    return fetchCityForecast(city, controller.signal).then(
      (data) => {
        if (controller.signal.aborted || seq !== forecastSeqRef.current) return;
        setForecast(data);
        setIsLoadingForecast(false);
        setForecastError(null);
        setAnnouncement(`Loaded ${formatCityName(city)} forecast.`);
      },
      (err: unknown) => {
        if (controller.signal.aborted || seq !== forecastSeqRef.current) return;
        const message = errorMessage(err, "Could not load live forecast.");
        setIsLoadingForecast(false);
        setForecastError(message);
        setForecast(unavailableForecast(city));
        setAnnouncement(
          `Forecast unavailable for ${formatCityName(city)}. ${message}`,
        );
      },
    );
  }, []);

  const fetchLiveForecast = useCallback(
    (city: City) => {
      setIsLoadingForecast(true);
      setForecastError(null);
      return settleForecast(city);
    },
    [settleForecast],
  );

  useEffect(() => {
    const controller = new AbortController();
    void settleForecast(input.city, controller.signal);
    return () => controller.abort();
  }, [input.city, settleForecast]);

  useEffect(() => {
    return () => {
      forecastAbortRef.current?.abort();
      planAbortRef.current?.abort();
    };
  }, []);

  const generatePlan = useCallback(async (draft: PlanInput) => {
    const seq = ++planSeqRef.current;
    planAbortRef.current?.abort();
    const controller = new AbortController();
    planAbortRef.current = controller;

    const seenEdit = editSeqRef.current;
    setIsGenerating(true);
    setPlanError(null);
    setAnnouncement("Generating plan...");

    try {
      const planned = dateLiveRoutines(draft);
      const res = await fetch("/api/plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ input: planned, mode: "live" }),
        signal: controller.signal,
      });

      if (!res.ok) throw await planResponseError(res);
      const data = parsePlanResponse(await res.json());
      if (seq !== planSeqRef.current) return;

      setForecast(data.forecast);
      setPlan(data.plan);
      setGeneration(data.generation);
      setLastGeneratedInput(cloneInput(planned));
      if (editSeqRef.current === seenEdit) setIsDirty(false);
      setIsGenerating(false);
      setAnnouncement(
        `Plan updated (${data.generation === "ai" ? "AI-assisted" : "Rules-based"}) for ${formatCityName(data.forecast.city)}.`,
      );
    } catch (err) {
      if (controller.signal.aborted || seq !== planSeqRef.current) return;
      const message = errorMessage(err, "Could not generate plan.");
      setIsGenerating(false);
      setPlanError(message);
      setAnnouncement(`Plan generation failed: ${message}`);
    }
  }, []);

  const markDirty = useCallback(() => {
    editSeqRef.current += 1;
    if (plan !== null) {
      setIsDirty(true);
      setAnnouncement(
        "Inputs changed. Previous plan is out of date; regenerate to update.",
      );
    }
  }, [plan]);

  const handleInputChange = (next: PlanInput) => {
    setInput(next);
    markDirty();
  };

  const handleCityChange = (city: City) => {
    setIsLoadingForecast(true);
    setForecastError(null);
    setInput({ ...cloneInput(input), city });
    markDirty();
  };

  const handleAudienceChange = (audience: "family" | "school") => {
    const next = dateLiveRoutines(buildPresetInput(input.city, audience));
    setInput(next);
    markDirty();
  };

  return {
    input,
    forecast,
    plan,
    generation,
    lastGeneratedInput,
    isDirty,
    isLoadingForecast,
    isGenerating,
    forecastError,
    planError,
    printView,
    announcement,
    setPrintView,
    fetchLiveForecast,
    generatePlan,
    handleInputChange,
    handleCityChange,
    handleAudienceChange,
  };
}
