"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type {
  City,
  Forecast,
  Plan,
  PlanInput,
  PlanResponse,
} from "@/src/domain/types";
import {
  delhiSampleForecast,
  delhiSampleInput,
} from "@/src/fixtures/delhi-sample";
import { buildPresetInput, cloneInput, formatCityName } from "./aqi";
import { buildSampleFallbackPlan } from "./sampleFallback";
import { type PlanMode } from "./PlannerControls";

import { planResponseError } from "./planResponseError";

export function usePlanner() {
  const [input, setInput] = useState<PlanInput>(() =>
    cloneInput(delhiSampleInput),
  );
  const [mode, setMode] = useState<PlanMode>("live");
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [generation, setGeneration] = useState<"ai" | "rules" | null>(null);
  const [lastGeneratedInput, setLastGeneratedInput] =
    useState<PlanInput | null>(null);
  const [isDirty, setIsDirty] = useState(false);

  const [isLoadingForecast, setIsLoadingForecast] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [forecastError, setForecastError] = useState<string | null>(null);
  const [planError, setPlanError] = useState<string | null>(null);
  const [printView, setPrintView] = useState(false);
  const [announcement, setAnnouncement] = useState("");

  const forecastSeqRef = useRef(0);
  const forecastAbortRef = useRef<AbortController | null>(null);
  const planSeqRef = useRef(0);
  const planAbortRef = useRef<AbortController | null>(null);

  const fetchLiveForecast = useCallback(
    async (city: City, showLoading = true) => {
      const seq = ++forecastSeqRef.current;
      forecastAbortRef.current?.abort();
      const controller = new AbortController();
      forecastAbortRef.current = controller;

      if (showLoading) {
        setIsLoadingForecast(true);
        setForecastError(null);
      }

      try {
        const res = await fetch(
          `/api/forecast?city=${encodeURIComponent(city)}`,
          {
            signal: controller.signal,
          },
        );
        if (!res.ok) {
          throw new Error(`Forecast request failed (${res.status}).`);
        }
        const data = (await res.json()) as Forecast;
        if (seq !== forecastSeqRef.current) return;
        setForecast(data);
        setIsLoadingForecast(false);
        setForecastError(null);
        setAnnouncement(`Loaded ${formatCityName(city)} forecast.`);
      } catch (err) {
        if (controller.signal.aborted || seq !== forecastSeqRef.current) return;
        const message =
          err instanceof Error ? err.message : "Could not load live forecast.";
        setIsLoadingForecast(false);
        setForecastError(message);
        setForecast({
          city,
          timezone: "Asia/Kolkata",
          provenance: "open-meteo",
          freshness: "unavailable",
          retrievedAt: null,
          attribution: "Open-Meteo Air Quality API",
          hours: [],
        });
        setAnnouncement(
          `Forecast unavailable for ${formatCityName(city)}. ${message}`,
        );
      }
    },
    [],
  );

  useEffect(() => {
    if (mode !== "live") return;
    const controller = new AbortController();
    const seq = ++forecastSeqRef.current;
    forecastAbortRef.current?.abort();
    forecastAbortRef.current = controller;

    fetch(`/api/forecast?city=${encodeURIComponent(input.city)}`, {
      signal: controller.signal,
    })
      .then(async (res) => {
        if (!res.ok) {
          throw new Error(`Forecast request failed (${res.status}).`);
        }
        return (await res.json()) as Forecast;
      })
      .then((data) => {
        if (controller.signal.aborted || seq !== forecastSeqRef.current) return;
        setForecast(data);
        setIsLoadingForecast(false);
        setForecastError(null);
        setAnnouncement(`Loaded ${formatCityName(input.city)} forecast.`);
      })
      .catch((err) => {
        if (controller.signal.aborted || seq !== forecastSeqRef.current) return;
        const message =
          err instanceof Error ? err.message : "Could not load live forecast.";
        setIsLoadingForecast(false);
        setForecastError(message);
        setForecast({
          city: input.city,
          timezone: "Asia/Kolkata",
          provenance: "open-meteo",
          freshness: "unavailable",
          retrievedAt: null,
          attribution: "Open-Meteo Air Quality API",
          hours: [],
        });
        setAnnouncement(
          `Forecast unavailable for ${formatCityName(input.city)}. ${message}`,
        );
      });

    return () => {
      controller.abort();
    };
  }, [mode, input.city]);

  const generatePlan = useCallback(
    async (targetInput: PlanInput, targetMode: PlanMode) => {
      const seq = ++planSeqRef.current;
      planAbortRef.current?.abort();
      const controller = new AbortController();
      planAbortRef.current = controller;

      setIsGenerating(true);
      setPlanError(null);
      setAnnouncement("Generating plan...");

      try {
        const res = await fetch("/api/plan", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ input: targetInput, mode: targetMode }),
          signal: controller.signal,
        });

        const usedSampleFallback =
          res.status === 404 && targetMode === "sample";
        if (!usedSampleFallback && !res.ok) {
          throw await planResponseError(res);
        }

        const data = usedSampleFallback
          ? buildSampleFallbackPlan(targetInput, delhiSampleForecast)
          : ((await res.json()) as PlanResponse);
        if (seq !== planSeqRef.current) return;

        setForecast(data.forecast);
        setPlan(data.plan);
        setGeneration(data.generation);
        setLastGeneratedInput(cloneInput(targetInput));
        setIsDirty(false);
        setIsGenerating(false);
        setAnnouncement(
          usedSampleFallback
            ? "Sample day plan updated using rules-based planner."
            : `Plan updated (${data.generation === "ai" ? "AI-assisted" : "Rules-based"}) for ${formatCityName(data.forecast.city)}.`,
        );
      } catch (err) {
        if (controller.signal.aborted || seq !== planSeqRef.current) return;
        const message =
          err instanceof Error ? err.message : "Could not generate plan.";
        setIsGenerating(false);
        setPlanError(message);
        setAnnouncement(`Plan generation failed: ${message}`);
      }
    },
    [],
  );

  const markDirty = useCallback(() => {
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
    const next = { ...cloneInput(input), city };
    setInput(next);
    if (mode === "sample" && city !== "delhi") {
      setMode("live");
    }
    markDirty();
  };

  const handleAudienceChange = (audience: "family" | "school") => {
    const next = buildPresetInput(input.city, audience);
    setInput(next);
    markDirty();
  };

  const handleModeChange = (nextMode: PlanMode) => {
    setMode(nextMode);
    setForecastError(null);
    setPlanError(null);
    if (nextMode === "sample") {
      const sampleInput = buildPresetInput("delhi", input.audience);
      setInput(sampleInput);
      setForecast(delhiSampleForecast);
      void generatePlan(sampleInput, "sample");
    } else {
      markDirty();
    }
  };

  const handleOpenSample = () => {
    setMode("sample");
    setForecastError(null);
    setPlanError(null);
    const sampleInput = cloneInput(delhiSampleInput);
    setInput(sampleInput);
    setForecast(delhiSampleForecast);
    void generatePlan(sampleInput, "sample");
  };

  return {
    input,
    mode,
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
    handleModeChange,
    handleOpenSample,
  };
}
