"use client"

import { useState, useSyncExternalStore } from "react"
import Link from "next/link"
import { ArrowLeft, Printer } from "lucide-react"

export interface VacationFormInitial {
  fullName: string
  position: string
  documentNumber: string
  startDate: string // YYYY-MM-DD o ""
  endDate: string
  daysCount: string
  reason: string
}

type Company = "padel360" | "structec"

const COMPANIES: Record<Company, { label: string; logo: string; fit: "contain" | "cover" }> = {
  padel360: { label: "Padel 360", logo: "/Logo2padel360.webp", fit: "contain" },
  // El PNG de Structec es cuadrado con mucho margen: "cover" recorta el aire.
  structec: { label: "Structec", logo: "/logostructec.png", fit: "cover" },
}

interface DateParts {
  day: string
  month: string
  year: string
}

interface FormState {
  // null = todavía no se editó: se muestra la fecha de hoy.
  requestDate: string | null
  fullName: string
  position: string
  documentNumber: string
  area: string
  programmed: boolean
  reprogrammed: boolean
  start: DateParts
  end: DateParts
  daysCount: string
  reason: string
}

// La fecha de "hoy" sale del navegador (no del servidor, que puede estar en
// otra zona horaria). En el render del servidor queda vacía hasta hidratar.
const noopSubscribe = () => () => {}
function todayLabel() {
  return new Date().toLocaleDateString("es", { day: "2-digit", month: "2-digit", year: "numeric" })
}

function splitDate(iso: string): DateParts {
  const [year = "", month = "", day = ""] = iso ? iso.split("-") : []
  return { day, month, year }
}

export function VacationFormSheet({ initial, backHref }: { initial: VacationFormInitial; backHref: string }) {
  const [company, setCompany] = useState<Company>("padel360")
  const today = useSyncExternalStore(noopSubscribe, todayLabel, () => "")
  const [form, setForm] = useState<FormState>({
    requestDate: null,
    fullName: initial.fullName,
    position: initial.position,
    documentNumber: initial.documentNumber,
    area: "",
    programmed: true,
    reprogrammed: false,
    start: splitDate(initial.startDate),
    end: splitDate(initial.endDate),
    daysCount: initial.daysCount,
    reason: initial.reason,
  })

  const set = <K extends keyof FormState>(key: K, value: FormState[K]) => setForm((f) => ({ ...f, [key]: value }))

  return (
    <div className="min-h-screen bg-gray-100 print:bg-white">
      <style>{`@page { size: A4 portrait; margin: 12mm; }`}</style>

      <div className="print:hidden sticky top-0 z-10 bg-white border-b border-border">
        <div className="max-w-[210mm] mx-auto px-4 py-3 flex items-center gap-3 flex-wrap">
          <Link href={backHref} className="text-sm text-gray-500 hover:text-gray-900 flex items-center gap-1.5">
            <ArrowLeft className="w-4 h-4" />
            Volver
          </Link>
          <div className="flex-1" />
          <span className="text-sm text-gray-500">Empresa:</span>
          <div className="flex rounded-lg border border-border overflow-hidden">
            {(Object.keys(COMPANIES) as Company[]).map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setCompany(key)}
                className={`px-3 py-1.5 text-sm transition-colors ${
                  company === key ? "bg-gray-900 text-white" : "bg-white text-gray-700 hover:bg-gray-50"
                }`}
              >
                {COMPANIES[key].label}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-900 text-white text-sm hover:bg-gray-800"
          >
            <Printer className="w-4 h-4" />
            Imprimir
          </button>
        </div>
        <p className="max-w-[210mm] mx-auto px-4 pb-3 text-xs text-gray-400">
          Completá o corregí los campos directamente sobre el formulario; las dos copias se actualizan juntas.
        </p>
      </div>

      <div className="max-w-[210mm] mx-auto bg-white my-6 print:my-0 p-[10mm] print:p-0 shadow-sm print:shadow-none text-black">
        <FormCopy company={company} form={form} today={today} setForm={setForm} set={set} />
        <div className="my-[14mm] border-t border-dashed border-gray-400 relative">
          <span className="absolute left-1/2 -translate-x-1/2 -top-2 bg-white px-2 text-[9px] text-gray-400">
            ✂ cortar aquí
          </span>
        </div>
        <FormCopy company={company} form={form} today={today} setForm={setForm} set={set} />
      </div>
    </div>
  )
}

interface CopyProps {
  company: Company
  form: FormState
  today: string
  setForm: React.Dispatch<React.SetStateAction<FormState>>
  set: <K extends keyof FormState>(key: K, value: FormState[K]) => void
}

function FormCopy({ company, form, today, setForm, set }: CopyProps) {
  const { label, logo, fit } = COMPANIES[company]
  const setDate = (key: "start" | "end", part: keyof DateParts, value: string) =>
    set(key, { ...form[key], [part]: value.replace(/\D/g, "") })

  return (
    <div className="border-2 border-black text-[13px] leading-tight break-inside-avoid">
      {/* Encabezado */}
      <div className="grid grid-cols-[1fr_150px_130px] border-b border-black">
        <div className="border-r border-black font-bold">
          <div className="px-2 py-1 border-b border-black">FORMULARIO</div>
          <div className="px-2 py-1">SOLICITUD DE VACACIONES</div>
        </div>
        <div className="border-r border-black text-center">
          <div className="px-2 py-1 border-b border-black font-bold uppercase">{label}</div>
          <label className="px-2 py-0.5 flex items-center justify-center gap-1">
            <span className="font-bold">Fecha:</span>
            <input
              value={form.requestDate ?? today}
              onChange={(e) => set("requestDate", e.target.value)}
              placeholder="dd/mm/aaaa"
              className="w-[82px] text-center outline-none focus:bg-yellow-50 print:focus:bg-transparent"
            />
          </label>
        </div>
        <div className="h-[46px] flex items-center justify-center overflow-hidden p-1">
          {/* eslint-disable-next-line @next/next/no-img-element -- img simple: se imprime tal cual, sin optimizador */}
          <img
            src={logo}
            alt={label}
            className={fit === "cover" ? "w-[124px] max-w-none shrink-0" : "max-h-full max-w-full object-contain"}
          />
        </div>
      </div>

      <SectionTitle letter="A." text="INFORMACIÓN DEL TRABAJADOR (datos llenados por el solicitante)" />
      <div className="px-6 py-3 space-y-1.5">
        <Row label="Nombre Completo :">
          <Box value={form.fullName} onChange={(v) => set("fullName", v)} />
        </Row>
        <div className="flex items-center gap-3">
          <Row label="Cargo:" className="flex-[3]">
            <Box value={form.position} onChange={(v) => set("position", v)} />
          </Row>
          <span className="shrink-0">C.I.:</span>
          <Box value={form.documentNumber} onChange={(v) => set("documentNumber", v)} className="flex-[1.3]" />
        </div>
        <Row label="Área Organizacional:">
          <Box value={form.area} onChange={(v) => set("area", v)} />
        </Row>
      </div>

      <SectionTitle letter="B." text="TIEMPO DE SOLICITUD (datos llenados por el solicitante)" />
      <div className="px-6 pt-3 pb-2">
        <div className="flex justify-center gap-12 mb-1">
          <label className="flex items-center gap-2 cursor-pointer">
            Vacación Programada:
            <CheckBox
              checked={form.programmed}
              onChange={(v) => setForm((f) => ({ ...f, programmed: v, reprogrammed: v ? false : f.reprogrammed }))}
            />
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            Vacación Reprogramada:
            <CheckBox
              checked={form.reprogrammed}
              onChange={(v) => setForm((f) => ({ ...f, reprogrammed: v, programmed: v ? false : f.programmed }))}
            />
          </label>
        </div>

        <div className="flex items-center gap-4">
          <div className="flex-1">
            <div className="grid grid-cols-[150px_70px_20px_70px_20px_70px] items-center gap-y-1.5 text-center">
              <span />
              <span className="italic text-[12px]">día</span>
              <span>/</span>
              <span className="italic text-[12px]">mes</span>
              <span>/</span>
              <span className="italic text-[12px]">año</span>

              <span className="text-left">Inicio de Vacación:</span>
              <DateBoxes value={form.start} onChange={(p, v) => setDate("start", p, v)} />

              <span className="text-left">Fin de Vacación:</span>
              <DateBoxes value={form.end} onChange={(p, v) => setDate("end", p, v)} />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-center text-[12px] w-[70px]">Días de Vacación a utilizar:</span>
            <input
              value={form.daysCount}
              onChange={(e) => set("daysCount", e.target.value.replace(/[^\d.,]/g, ""))}
              className="w-[52px] h-[52px] border border-black text-center text-lg font-semibold outline-none focus:bg-yellow-50 print:focus:bg-transparent"
            />
          </div>
        </div>

        <div className="flex items-start gap-3 mt-3">
          <span className="w-[120px] shrink-0 pt-0.5">Motivo:</span>
          <textarea
            value={form.reason}
            onChange={(e) => set("reason", e.target.value)}
            rows={2}
            className="flex-1 border border-black px-1.5 py-0.5 resize-none outline-none focus:bg-yellow-50 print:focus:bg-transparent"
          />
        </div>

        <div className="grid grid-cols-2 gap-16 px-4 mt-12">
          <div className="border-t-2 border-black pt-1 text-center font-bold text-[12px]">
            Autorizado por el Inmediato Superior
          </div>
          <div className="border-t-2 border-black pt-1 text-center font-bold text-[12px]">Firma del Trabajador</div>
        </div>
      </div>

      <div className="border-t border-black px-2 py-1 text-[9px] text-center">
        <span className="font-bold">NOTA:</span> El presente formulario debe ser presentado debidamente firmado 24
        horas antes en oficinas de RRHH de {label}, para su registro correspondiente en el sistema. No se aceptarán
        cambios solicitados por ningún otro medio.
      </div>
    </div>
  )
}

function SectionTitle({ letter, text }: { letter: string; text: string }) {
  return (
    <div className="flex bg-gray-200 border-b border-black font-bold italic print:[-webkit-print-color-adjust:exact] print:[print-color-adjust:exact]">
      <span className="px-3 py-0.5 not-italic w-12">{letter}</span>
      <span className="py-0.5 flex-1 text-center">{text}</span>
    </div>
  )
}

function Row({ label, children, className = "" }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <span className="w-[150px] shrink-0">{label}</span>
      {children}
    </div>
  )
}

const BOX_CLASS = "border border-black h-[22px] px-1.5 outline-none focus:bg-yellow-50 print:focus:bg-transparent min-w-0"

function Box({ value, onChange, className = "" }: { value: string; onChange: (v: string) => void; className?: string }) {
  return <input value={value} onChange={(e) => onChange(e.target.value)} className={`${BOX_CLASS} flex-1 ${className}`} />
}

function DateBoxes({ value, onChange }: { value: DateParts; onChange: (part: keyof DateParts, v: string) => void }) {
  return (
    <>
      <input value={value.day} maxLength={2} onChange={(e) => onChange("day", e.target.value)} className={`${BOX_CLASS} w-full text-center`} />
      <span />
      <input value={value.month} maxLength={2} onChange={(e) => onChange("month", e.target.value)} className={`${BOX_CLASS} w-full text-center`} />
      <span />
      <input value={value.year} maxLength={4} onChange={(e) => onChange("year", e.target.value)} className={`${BOX_CLASS} w-full text-center`} />
    </>
  )
}

function CheckBox({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <span className="relative inline-flex w-[18px] h-[16px] border border-black items-center justify-center">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="absolute inset-0 opacity-0 cursor-pointer" />
      {checked && <span className="font-bold text-[13px] leading-none">X</span>}
    </span>
  )
}
