import { useState } from "react";
import React from "react";
import "../../styles/tabs.css";

export function Tabs({ defaultValue, children, className = "" }) {
  const [activeTab, setActiveTab] = useState(defaultValue);

  return (
    <div className={`tabs ${className}`} data-value={activeTab}>
      {React.Children.toArray(children).map((child) =>
        child.type === TabsList
          ? React.cloneElement(child, { activeTab, setActiveTab })
          : React.cloneElement(child, { activeTab })
      )}
    </div>
  );
}

export function TabsList({ children, activeTab, setActiveTab, className = "" }) {
  return (
    <div className={`tabs-list ${className}`}>
      {React.Children.toArray(children).map((child) =>
        React.cloneElement(child, { activeTab, setActiveTab })
      )}
    </div>
  );
}

export function TabsTrigger({ value, children, activeTab, setActiveTab, className = "" }) {
  return (
    <button
      className={`tabs-trigger ${activeTab === value ? "active" : ""} ${className}`}
      onClick={() => setActiveTab(value)}
    >
      {children}
    </button>
  );
}

export function TabsContent({ value, activeTab, children, className = "" }) {
  if (activeTab !== value) return null;
  return <div className={`tabs-content ${className}`}>{children}</div>;
}

Tabs.displayName = "Tabs";
TabsList.displayName = "TabsList";
TabsTrigger.displayName = "TabsTrigger";
TabsContent.displayName = "TabsContent";
