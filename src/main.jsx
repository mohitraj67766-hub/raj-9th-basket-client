import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
// import DynamicMetaPixel from "./components/DynamicMetaPixel.jsx";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    {/* <DynamicMetaPixel /> */}
    <App />
  </StrictMode>,
);
