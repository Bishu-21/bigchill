"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import styles from "@/app/bigchill.module.css";
import type { City, Forecast, Plan, PlanInput, PlanResponse } from "@/src/domain/types";
import { delhiSampleForecast, delhiSampleInput } from "@/src/fixtures/delhi-sample";
import { buildPresetInput, buildSampleFallbackPlan, cloneInput, formatCityName } from "./aqi";
import { ForecastTable } from "./ForecastTable";
import { PlanComparison } from "./PlanComparison";
import { PlannerControls, type PlanMode } from "./PlannerControls";
import { SchoolAdvisoryPrint } from "./SchoolAdvisoryPrint";

export function BigchillApp() {
  const [input, setInput] = useState<PlanInput>(() => cloneInput(delhiSampleInput));
  const [mode, setMode] = useState<PlanMode>("live");
  const [forecast, setForecast] = useState<Forecast | null>(null);
  const [plan, setPlan] = useState<Plan | null>(null);
  const [generation, setGeneration] = useState<"ai" | "rules" | null>(null);
  const [lastGeneratedInput, setLastGeneratedInput] = useState<PlanInput | null>(null);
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

  const fetchLiveForecast = useCallback(async (city: City, showLoading = true) => {
    const seq = ++forecastSeqRef.current;
    forecastAbortRef.current?.abort();
    const controller = new AbortController();
    forecastAbortRef.current = controller;

    if (showLoading) {
      setIsLoadingForecast(true);
      setForecastError(null);
    }

    try {
      const res = await fetch(`/api/forecast?city=${encodeURIComponent(city)}`, {
        signal: controller.signal,
      });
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
      setAnnouncement(`Forecast unavailable for ${formatCityName(city)}. ${message}`);
    }
  }, []);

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
        setAnnouncement(`Forecast unavailable for ${formatCityName(input.city)}. ${message}`);
      });

    return () => {
      controller.abort();
    };
  }, [mode, input.city]);

  const generatePlan = useCallback(async (targetInput: PlanInput, targetMode: PlanMode) => {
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

      if (res.status === 404 && targetMode === "sample") {
        // Local sample fallback only when /api/plan is not yet mounted.
        const fallback = buildSampleFallbackPlan(targetInput, delhiSampleForecast);
        if (seq !== planSeqRef.current) return;
        setForecast(fallback.forecast);
        setPlan(fallback.plan);
        setGeneration(fallback.generation);
        setLastGeneratedInput(cloneInput(targetInput));
        setIsDirty(false);
        setIsGenerating(false);
        setAnnouncement("Sample day plan updated using rules-based planner.");
        return;
      }

      if (!res.ok) {
        let detail = `Plan request failed (${res.status}).`;
        try {
          const body = (await res.json()) as { error?: string };
          if (body.error) detail = body.error;
        } catch {
          // Keep status message
        }
        throw new Error(detail);
      }

      const data = (await res.json()) as PlanResponse;
      if (seq !== planSeqRef.current) return;

      setForecast(data.forecast);
      setPlan(data.plan);
      setGeneration(data.generation);
      setLastGeneratedInput(cloneInput(targetInput));
      setIsDirty(false);
      setIsGenerating(false);
      setAnnouncement(
        `Plan updated (${data.generation === "ai" ? "AI-assisted" : "Rules-based"}) for ${formatCityName(data.forecast.city)}.`
      );
    } catch (err) {
      if (controller.signal.aborted || seq !== planSeqRef.current) return;
      const message = err instanceof Error ? err.message : "Could not generate plan.";
      setIsGenerating(false);
      setPlanError(message);
      setAnnouncement(`Plan generation failed: ${message}`);
    }
  }, []);

  const markDirty = useCallback(() => {
    if (plan !== null) {
      setIsDirty(true);
      setAnnouncement("Inputs changed. Previous plan is out of date; regenerate to update.");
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

  return (
    <div className={styles.page}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>

      <div className={styles.container}>
        <header className={`${styles.header} ${styles.noPrint}`}>
          <div className={styles.headerTop}>
            <p className={styles.brand}>bigchill</p>
            {mode !== "sample" ? (
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={handleOpenSample}
              >
                Open Delhi sample day
              </button>
            ) : (
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => handleModeChange("live")}
              >
                Switch to live forecast
              </button>
            )}
          </div>
          <h1 className={styles.title}>What can my family change today?</h1>
          <p className={styles.subtitle}>
            Compare your current day against a lower-PM2.5 schedule, low-cost indoor actions, and
            realistic transport swaps—keeping fixed commitments intact.
          </p>
        </header>

        <div className={styles.srOnly} role="status" aria-live="polite">
          {announcement}
        </div>

        <main id="main-content" className={styles.container}>
          {mode === "sample" && (
            <div className={`${styles.banner} ${styles.bannerSample} ${styles.noPrint}`} role="status">
              <span>
                <strong>Sample day active:</strong> Illustrative Delhi severe-smog fixture (not a
                live forecast).
              </span>
            </div>
          )}

          {isLoadingForecast && (
            <div className={`${styles.banner} ${styles.bannerSample} ${styles.noPrint}`} role="status">
              <span>Loading live forecast for {formatCityName(input.city)}...</span>
            </div>
          )}

          {forecastError && (
            <div className={`${styles.banner} ${styles.bannerError} ${styles.noPrint}`} role="alert">
              <span>
                <strong>Forecast error:</strong> {forecastError}
              </span>
              <div className={styles.actionsBar}>
                <button
                  type="button"
                  className={styles.buttonSecondary}
                  onClick={() => void fetchLiveForecast(input.city)}
                >
                  Retry forecast
                </button>
                <button
                  type="button"
                  className={styles.buttonSecondary}
                  onClick={handleOpenSample}
                >
                  Open Delhi sample day
                </button>
              </div>
            </div>
          )}

          {planError && (
            <div className={`${styles.banner} ${styles.bannerError} ${styles.noPrint}`} role="alert">
              <span>
                <strong>Plan error:</strong> {planError}
              </span>
              <button
                type="button"
                className={styles.buttonSecondary}
                onClick={() => void generatePlan(input, mode)}
              >
                Retry plan
              </button>
            </div>
          )}

          {printView ? (
            <SchoolAdvisoryPrint
              forecast={forecast}
              plan={plan}
              onClose={() => setPrintView(false)}
            />
          ) : (
            <>
              <PlannerControls
                input={input}
                mode={mode}
                isGenerating={isGenerating}
                hasPlan={plan !== null}
                onCityChange={handleCityChange}
                onAudienceChange={handleAudienceChange}
                onModeChange={handleModeChange}
                onInputChange={handleInputChange}
                onSubmit={() => void generatePlan(input, mode)}
                onOpenPrintView={() => setPrintView(true)}
              />

              <PlanComparison
                forecast={forecast}
                plan={plan}
                generation={generation}
                lastGeneratedInput={lastGeneratedInput}
                isDirty={isDirty}
                isGenerating={isGenerating}
                onRegenerate={() => void generatePlan(input, mode)}
              />

              <ForecastTable forecast={forecast} />
            </>
          )}
        </main>
      </div>
    </div>
  );
}
