"use client";

import styles from "@/app/bigchill.module.css";
import { formatCityName } from "./aqi";
import { ForecastTable } from "./ForecastTable";
import { ForecastSummary } from "./ForecastSummary";
import { PlanComparison } from "./PlanComparison";
import { PlannerControls } from "./PlannerControls";
import { SchoolAdvisoryPrint } from "./SchoolAdvisoryPrint";

import { LocaleProvider, useLocale } from "./locale";
import { usePlanner } from "./usePlanner";

export function BigchillApp() {
  return (
    <LocaleProvider>
      <AppBody />
    </LocaleProvider>
  );
}

function AppBody() {
  const { lang, setLang, t } = useLocale();
  const {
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
            </div>
            <div className={styles.headerTop}>
              <h1 className={styles.title}>
                {input.audience === "school"
                  ? t("schoolTitle")
                  : t("familyTitle")}
              </h1>
              <div role="group" aria-label="Language">
                <button
                  type="button"
                  className={styles.buttonSecondary}
                  aria-pressed={lang === "en"}
                  onClick={() => setLang("en")}
                >
                  English
                </button>
                <button
                  type="button"
                  className={styles.buttonSecondary}
                  aria-pressed={lang === "hi"}
                  onClick={() => setLang("hi")}
                >
                  हिन्दी
                </button>
              </div>
            </div>
            <p className={styles.subtitle}>
              {t("subtitle")} {formatCityName(input.city)}. {t("languageNote")}
            </p>
          </header>

          <div className={styles.srOnly} role="status" aria-live="polite">
            {announcement}
          </div>

          <main id="main-content" className={styles.container}>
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
                  onClick={() => void generatePlan(input)}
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
                <ForecastSummary forecast={forecast} plan={plan} />
                <div className={styles.workspace}>
                  <PlannerControls
                    input={input}
                    isGenerating={isGenerating}
                    hasPlan={plan !== null}
                    onCityChange={handleCityChange}
                    onAudienceChange={handleAudienceChange}
                    onInputChange={handleInputChange}
                    onSubmit={() => void generatePlan(input)}
                    onOpenPrintView={() => setPrintView(true)}
                  />

                  <PlanComparison
                    forecast={forecast}
                    plan={plan}
                    generation={generation}
                    lastGeneratedInput={lastGeneratedInput}
                    isDirty={isDirty}
                    isGenerating={isGenerating}
                    onRegenerate={() => void generatePlan(input)}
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
