import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { Workbench } from "@/components/ocs-workbench";
import "./styles.css";

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root");

createRoot(root).render(
  <StrictMode>
    <Workbench />
  </StrictMode>,
);
