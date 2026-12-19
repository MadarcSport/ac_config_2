"use client";

import { useState } from "react";
import { ClipboardList, FileDown, Settings2, UserRound } from "lucide-react";

import { Scene } from "@/components/canvas/Scene";
import { Sidebar } from "@/components/ui/Sidebar";
import { CoolingProvider, LoadCard, Profile, useCooling } from "@/components/ui/Cooling";
import { CloudQuoteControls, useCloudQuote } from "@/components/ui/CloudQuote";
import { ExportPage } from "@/components/ui/ExportPage";
import { useConfiguratorStore } from "@/store/useConfiguratorStore";

type AppTab = "info" | "configuration" | "export";

const tabs: { id: AppTab; label: string; description: string }[] = [
  {
    id: "info",
    label: "Info",
    description: "Customer and building details",
  },
  {
    id: "configuration",
    label: "Configuration",
    description: "Rooms, AC units, and piping",
  },
  {
    id: "export",
    label: "Export",
    description: "Save & print a quote",
  },
];

function InfoPage() {
  const { customerInfo, updateCustomerInfo } = useConfiguratorStore();

  return (
    <section className="min-h-0 flex-1 overflow-y-auto bg-slate-100 p-4 sm:p-6 lg:p-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-start gap-4">
            <div className="rounded-2xl bg-blue-50 p-3 text-blue-600">
              <UserRound size={28} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-600">
                Project information
              </p>
              <h1 className="mt-2 text-2xl font-bold text-slate-950">
                Customer Information
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-500">
                Enter the customer and installation site details for the quote.
              </p>
            </div>
          </div>
        </div>

        <form className="grid gap-4 rounded-3xl border border-slate-200 bg-white p-6 shadow-sm md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Customer name</span>
            <input
              type="text"
              value={customerInfo.name}
              onChange={(event) =>
                updateCustomerInfo({ name: event.target.value })
              }
              placeholder="John Smith"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Phone number</span>
            <input
              type="tel"
              value={customerInfo.phone}
              onChange={(event) =>
                updateCustomerInfo({ phone: event.target.value })
              }
              placeholder="+33 6 00 00 00 00"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700 md:col-span-2">
            <span>Address</span>
            <input
              type="text"
              value={customerInfo.address}
              onChange={(event) =>
                updateCustomerInfo({ address: event.target.value })
              }
              placeholder="Street, postal code, city"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Email</span>
            <input
              type="email"
              value={customerInfo.email}
              onChange={(event) =>
                updateCustomerInfo({ email: event.target.value })
              }
              placeholder="customer@example.com"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Construction year</span>
            <input
              type="number"
              value={customerInfo.constructionDate}
              onChange={(event) =>
                updateCustomerInfo({ constructionDate: event.target.value })
              }
              placeholder="e.g. 1998"
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>

          <label className="space-y-2 text-sm font-medium text-slate-700">
            <span>Type of building</span>
            <select
              value={customerInfo.buildingType}
              onChange={(event) =>
                updateCustomerInfo({
                  buildingType: event.target
                    .value as typeof customerInfo.buildingType,
                })
              }
              className="w-full rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            >
              <option value="house">House</option>
              <option value="apartment">Apartment</option>
              <option value="office">Office</option>
              <option value="commercial">Commercial</option>
              <option value="other">Other</option>
            </select>
          </label>

          <Profile />
          <label className="space-y-2 text-sm font-medium text-slate-700 md:col-span-2">
            <span>Additional notes</span>
            <textarea
              value={customerInfo.notes}
              onChange={(event) =>
                updateCustomerInfo({ notes: event.target.value })
              }
              placeholder="Access constraints, insulation notes, customer requests..."
              rows={5}
              className="w-full resize-none rounded-xl border border-slate-300 px-4 py-3 text-slate-900 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-100"
            />
          </label>
        </form>
      </div>
    </section>
  );
}

function ConfigurationPage() {
  const { room } = useCooling();
  return (
    <section className="flex min-h-0 flex-1 flex-col overflow-hidden bg-slate-100 lg:flex-row">
      <div className="h-[48vh] lg:h-full">
        <Sidebar />
      </div>
      <div className="relative min-h-0 flex-1">
        <Scene />
        {room && (
          <div className="panel absolute left-3 top-3 max-h-[45%] max-w-[90%] overflow-auto shadow-md sm:max-w-sm">
            <LoadCard />
          </div>
        )}
      </div>
    </section>
  );
}

export default function ConfiguratorPage() {
  const cloud = useCloudQuote();
  const [activeTab, setActiveTab] = useState<AppTab>("configuration");
  const [capture, setCapture] = useState<string>();
  function switchTab(tab: AppTab) {
    if (activeTab === "configuration") {
      const canvas = document.querySelector("main canvas");
      setCapture(
        canvas instanceof HTMLCanvasElement
          ? canvas.toDataURL("image/jpeg", 0.8)
          : undefined,
      );
    }
    setActiveTab(tab);
  }

  return (
    <CoolingProvider>
      <main className="flex h-dvh w-screen flex-col overflow-hidden bg-slate-100">
        <header className="z-20 border-b border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 px-4 py-4 lg:flex-row lg:items-center lg:justify-between lg:px-6">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.25em] text-blue-600">
                Reversible AC
              </p>
              <h1 className="text-xl font-bold text-slate-950">
                HVAC 3D Configurator
              </h1>
            </div>

            <nav className="grid grid-cols-3 gap-1 rounded-2xl bg-slate-100 p-1">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;
                const Icon =
                  tab.id === "info"
                    ? ClipboardList
                    : tab.id === "configuration"
                      ? Settings2
                      : FileDown;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => switchTab(tab.id)}
                    className={`flex min-w-0 items-center justify-center gap-2 rounded-xl px-1 py-3 text-left transition sm:px-4 ${
                      isActive
                        ? "bg-slate-950 text-white shadow-sm"
                        : "text-slate-600 hover:bg-white hover:text-slate-950"
                    }`}
                  >
                    <Icon size={18} className="hidden shrink-0 sm:block" />
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold">
                        {tab.label}
                      </span>
                      <span
                        className={`hidden truncate text-xs sm:block ${
                          isActive ? "text-slate-300" : "text-slate-400"
                        }`}
                      >
                        {tab.description}
                      </span>
                    </span>
                  </button>
                );
              })}
            </nav>
          </div>
          <CloudQuoteControls cloud={cloud} />
        </header>

        {activeTab === "info" ? <InfoPage /> : null}
        {activeTab === "configuration" ? <ConfigurationPage /> : null}
        {activeTab === "export" ? (
          <ExportPage capture={capture} cloudPending={cloud.pending}
            saveForPdf={cloud.session ? cloud.save : undefined} />
        ) : null}
      </main>
    </CoolingProvider>
  );
}
