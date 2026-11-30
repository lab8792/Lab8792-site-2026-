import { Toaster } from "@/components/ui/toaster";
import { BrowserRouter as Router, Route, Routes } from "react-router-dom";
import PageNotFound from "./lib/PageNotFound";
import Home from "./pages/Home";

// Vite uses a relative base ("./") for the custom domain and GitHub Pages.
// React Router, however, needs an absolute pathname; "." causes a blank page.
const viteBase = import.meta.env.BASE_URL;
const routerBasename = viteBase.startsWith("/")
  ? viteBase.replace(/\/$/, "") || "/"
  : "/";

function App() {
  return (
    <Router basename={routerBasename}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="*" element={<PageNotFound />} />
      </Routes>
      <Toaster />
    </Router>
  );
}

export default App;
