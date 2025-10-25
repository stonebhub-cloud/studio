import { initializeApp, getApp, getApps, type FirebaseApp } from "firebase/app";
import { getDatabase } from "firebase/database";

let app: FirebaseApp;

export const getFirebaseApp = (projectId: string) => {
  if (getApps().length === 0) {
    const firebaseConfig = {
      databaseURL: `https://${projectId}-default-rtdb.firebaseio.com`,
    };
    app = initializeApp(firebaseConfig);
  } else {
    app = getApp();
  }
  return app;
};

export const getDb = (projectId: string) => {
  const app = getFirebaseApp(projectId);
  return getDatabase(app);
};
