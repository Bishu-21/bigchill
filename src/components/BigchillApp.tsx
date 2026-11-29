"use client";

import styles from "@/app/bigchill.module.css";
import { formatCityName } from "./aqi";
import { ForecastTable } from "./ForecastTable";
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
            Compare your current day against a lower-PM2.5 schedule, low-cost
            indoor actions, and realistic transport swaps—keeping fixed
            commitments intact.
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
