import { HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Activity } from "./pages/Activity";
import { Approvals } from "./pages/Approvals";
import { Audit } from "./pages/Audit";
import { Home } from "./pages/Home";
import { Rules } from "./pages/Rules";
import { RunDetail } from "./pages/RunDetail";

// HashRouter so the static build works on GitHub Pages without server rewrites.
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Home />} />
          <Route path="activity" element={<Activity />} />
          <Route path="activity/:id" element={<RunDetail />} />
          <Route path="approvals" element={<Approvals />} />
          <Route path="audit" element={<Audit />} />
          <Route path="rules" element={<Rules />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
