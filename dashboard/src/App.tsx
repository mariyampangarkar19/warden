import { HashRouter, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { Approvals } from "./pages/Approvals";
import { Audit } from "./pages/Audit";
import { Overview } from "./pages/Overview";
import { Policies } from "./pages/Policies";
import { RunDetail } from "./pages/RunDetail";
import { Runs } from "./pages/Runs";

// HashRouter so the static build works on GitHub Pages without server rewrites.
export function App() {
  return (
    <HashRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Overview />} />
          <Route path="runs" element={<Runs />} />
          <Route path="runs/:id" element={<RunDetail />} />
          <Route path="approvals" element={<Approvals />} />
          <Route path="audit" element={<Audit />} />
          <Route path="policies" element={<Policies />} />
        </Route>
      </Routes>
    </HashRouter>
  );
}
