import React from "react";
import ReactDOM from "react-dom/client";

// ✅ Import Bootstrap CSS (before your own styles)
import "bootstrap/dist/css/bootstrap.min.css";
import "./styles/main.css";

import App from "./App";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);
