"use client";

import styles from "@/app/bigchill.module.css";
import { formatCityName } from "./aqi";
import { ForecastTable } from "./ForecastTable";
import { ForecastSummary } from "./ForecastSummary";
import { PlanComparison } from "./PlanComparison";
import { PlannerControls } from "./PlannerControls";
import { SchoolAdvisoryPrint } from "./SchoolAdvisoryPrint";

import { usePlanner } from "./usePlanner";

export function BigchillApp() {
  const {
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
  } = usePlanner();
  return (
    <div className={styles.page}>
      <a href="#main-content" className={styles.skipLink}>
        Skip to main content
      </a>

      <div className={styles.dashboard}>
        <aside className={`${styles.sidebar} ${styles.noPrint}`}>
          <a className={styles.wordmark} href="#main-content">
            <span aria-hidden="true">b</span> bigchill
          </a>
          {!printView && (
            <nav aria-label="Planner sections">
              <a href="#planner-controls-heading">Your day</a>
              <a href="#plan-results-heading">Plan results</a>
              {forecast && <a href="#forecast-heading">Hourly forecast</a>}
            </nav>
          )}
        </aside>
        <div className={styles.container}>
          <header className={`${styles.header} ${styles.noPrint}`}>
            <div className={styles.headerTop}>
              <p className={styles.brand}>Air quality planner</p>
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
            <h1 className={styles.title}>
              {input.audience === "school"
                ? "How can this school community navigate today’s smog?"
                : "How can this family navigate today’s smog?"}
            </h1>
            <p className={styles.subtitle}>
              Low-emission daily routines, indoor air-quality actions, and
              sustainable alternatives for {formatCityName(input.city)}, fitted
              to this household’s commitments, equipment, budget, and transport.
              Each result states the direct impact. A lower outdoor hour is not
              a claim that the hour is safe.
            </p>
          </header>

          <div className={styles.srOnly} role="status" aria-live="polite">
            {announcement}
          </div>

          <main id="main-content" className={styles.container}>
            {mode === "sample" && (
              <div
                className={`${styles.banner} ${styles.bannerSample} ${styles.noPrint}`}
                role="status"
              >
                <span>
                  <strong>Sample day active:</strong> Illustrative Delhi
                  severe-smog fixture (not a live forecast).
                </span>
              </div>
            )}

            {isLoadingForecast && (
              <div
                className={`${styles.banner} ${styles.bannerSample} ${styles.noPrint}`}
                role="status"
              >
                <span>
                  Loading live forecast for {formatCityName(input.city)}...
                </span>
              </div>
            )}

            {forecastError && (
              <div
                className={`${styles.banner} ${styles.bannerError} ${styles.noPrint}`}
                role="alert"
              >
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
              <div
                className={`${styles.banner} ${styles.bannerError} ${styles.noPrint}`}
                role="alert"
              >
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
                <ForecastSummary forecast={forecast} />
                <div className={styles.workspace}>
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
                </div>

                <ForecastTable forecast={forecast} />
              </>
            )}
          </main>
        </div>
      </div>
    </div>
  );
}
