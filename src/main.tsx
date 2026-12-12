import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter, Route, Routes } from "react-router-dom";
import App from "./App";
import { Accessibility } from "./pages/Accessibility";
import { Home } from "./pages/Home";
import { NewBooks } from "./pages/NewBooks";
import { Recommender } from "./pages/Recommender";
import { Reviews } from "./pages/Reviews";
import { Stats } from "./pages/Stats";
import { Write } from "./pages/Write";
import { ThemeProvider } from "./theme";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ThemeProvider>
      <HashRouter>
        <Routes>
          <Route element={<App />}>
            <Route index element={<Home />} />
            <Route path="reviews" element={<Reviews />} />
            <Route path="recommender" element={<Recommender />} />
            <Route path="new-books" element={<NewBooks />} />
            <Route path="kids-reviews" element={<Reviews variant="kids" />} />
            <Route path="write" element={<Write />} />
            <Route path="kids-write" element={<Write variant="kids" />} />
            <Route path="stats" element={<Stats />} />
            <Route path="accessibility" element={<Accessibility />} />
          </Route>
        </Routes>
      </HashRouter>
    </ThemeProvider>
  </React.StrictMode>,
);
