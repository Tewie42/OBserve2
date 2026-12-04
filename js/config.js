/* Shared demo settings. No secrets. No build step. */
window.OBSERVE_CONFIG = {
  brand: "HazSee",
  tagline: "Safety made simple",
  demoNotice: "HazSee demo: data stays in this browser",
  /* Shown as a placeholder only. Never dialled or prefilled. */
  samplePhone: "261340000000",
  samplePhoneLabel: "Sample format only — not a real contact",
  storage: {
    maxPhotos: 3,
    maxEdge: 1024,
    jpegQuality: 0.62,
    maxPhotoChars: 140000,
    maxRecordChars: 450000
  },
  sampleMetrics: {
    label: "Sample data — not live counts",
    newObservations: 18,
    openActions: 12,
    incidentsReported: 5,
    reportsThisMonth: 27,
    translationAccuracy: "98%",
    avgResponseTime: "3 min",
    safetyCompliance: "97%",
    userSatisfaction: "4.8 ★"
  },
  sampleAlerts: [
    {
      level: "high",
      title: "Broken handrail on stair C",
      meta: "Sample data · high priority · 10 mins ago"
    },
    {
      level: "medium",
      title: "No PPE in warehouse",
      meta: "Sample data · medium priority · 30 mins ago"
    },
    {
      level: "low",
      title: "Spill in loading dock",
      meta: "Sample data · low priority · 1 hour ago"
    }
  ]
};
