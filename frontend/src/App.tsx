import { useMemo, useState } from 'react'
import axios from 'axios'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import './App.css'

type AuditRequest = {
  applicationName: string
  targetUrl: string
  bundleSizeKb: number
  jsRequests: number
  imageCount: number
  unoptimizedImages: number
  thirdPartyScripts: number
  lighthouseScore: number
  carbonPerVisitGco2: number
  usesLazyLoading: boolean
  usesCodeSplitting: boolean
  usesGreenHosting: boolean
}

type Recommendation = {
  priority: 'high' | 'medium' | 'low'
  title: string
  details: string
}

type AuditResponse = {
  applicationName: string
  targetUrl: string
  ecoScore: number
  ecoClass: string
  estimatedYearKg: number
  impactBreakdown: Record<string, number>
  recommendations: Recommendation[]
  generatedAt: string
}

const API_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:8080/api/v1/audit'

const initialForm: AuditRequest = {
  applicationName: 'React Commerce',
  targetUrl: 'https://react-commerce.example',
  bundleSizeKb: 920,
  jsRequests: 34,
  imageCount: 42,
  unoptimizedImages: 18,
  thirdPartyScripts: 5,
  lighthouseScore: 68,
  carbonPerVisitGco2: 2.4,
  usesLazyLoading: true,
  usesCodeSplitting: false,
  usesGreenHosting: false,
}

const priorityLabel: Record<Recommendation['priority'], string> = {
  high: 'Критично',
  medium: 'Важно',
  low: 'Рекомендация',
}

function App() {
  const [form, setForm] = useState<AuditRequest>(initialForm)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [result, setResult] = useState<AuditResponse | null>(null)

  const chartData = useMemo(() => {
    if (!result) {
      return []
    }
    return [
      { key: 'bundleEfficiency', name: 'Bundle', score: result.impactBreakdown.bundleEfficiency ?? 0 },
      { key: 'imageEfficiency', name: 'Images', score: result.impactBreakdown.imageEfficiency ?? 0 },
      { key: 'scriptsEfficiency', name: 'Scripts', score: result.impactBreakdown.scriptsEfficiency ?? 0 },
      { key: 'hostingEfficiency', name: 'Hosting', score: result.impactBreakdown.hostingEfficiency ?? 0 },
    ]
  }, [result])

  const ecoTone = useMemo(() => {
    if (!result) return 'tone-neutral'
    if (result.ecoScore >= 80) return 'tone-positive'
    if (result.ecoScore >= 60) return 'tone-warning'
    return 'tone-danger'
  }, [result])

  const onChangeNumber = (field: keyof AuditRequest) => (value: string) => {
    setForm((prev) => ({ ...prev, [field]: Number(value) }))
  }

  const onSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    setLoading(true)
    setError('')

    try {
      const response = await axios.post<AuditResponse>(API_URL, form, {
        headers: { 'Content-Type': 'application/json' },
      })
      setResult(response.data)
    } catch {
      setError('Не удалось получить аудит. Проверьте запуск Go API на порту 8080.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="page">
      <header className="hero">
        <p className="chip">Дипломный кейс: React + Go</p>
        <h1>Система автоматизированного эко-аудита клиентской части веб-приложений</h1>
        <p className="lead">
          Платформа оценивает экологическую устойчивость React-приложений, рассчитывает
          eco-score и формирует приоритетные рекомендации по снижению углеродного следа.
        </p>
      </header>

      <main className="layout">
        <section className="panel form-panel">
          <h2>Входные метрики проекта</h2>
          <form onSubmit={onSubmit}>
            <div className="grid">
              <label>
                Название приложения
                <input
                  value={form.applicationName}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, applicationName: event.target.value }))
                  }
                  required
                />
              </label>
              <label>
                URL проекта
                <input
                  value={form.targetUrl}
                  onChange={(event) => setForm((prev) => ({ ...prev, targetUrl: event.target.value }))}
                  required
                />
              </label>
              <label>
                Bundle size, KB
                <input
                  type="number"
                  value={form.bundleSizeKb}
                  onChange={(event) => onChangeNumber('bundleSizeKb')(event.target.value)}
                  min={0}
                />
              </label>
              <label>
                JS requests
                <input
                  type="number"
                  value={form.jsRequests}
                  onChange={(event) => onChangeNumber('jsRequests')(event.target.value)}
                  min={0}
                />
              </label>
              <label>
                Всего изображений
                <input
                  type="number"
                  value={form.imageCount}
                  onChange={(event) => onChangeNumber('imageCount')(event.target.value)}
                  min={0}
                />
              </label>
              <label>
                Неоптимизированных изображений
                <input
                  type="number"
                  value={form.unoptimizedImages}
                  onChange={(event) => onChangeNumber('unoptimizedImages')(event.target.value)}
                  min={0}
                />
              </label>
              <label>
                Third-party scripts
                <input
                  type="number"
                  value={form.thirdPartyScripts}
                  onChange={(event) => onChangeNumber('thirdPartyScripts')(event.target.value)}
                  min={0}
                />
              </label>
              <label>
                Lighthouse score
                <input
                  type="number"
                  value={form.lighthouseScore}
                  onChange={(event) => onChangeNumber('lighthouseScore')(event.target.value)}
                  min={0}
                  max={100}
                />
              </label>
              <label>
                gCO2 на визит
                <input
                  type="number"
                  value={form.carbonPerVisitGco2}
                  onChange={(event) => onChangeNumber('carbonPerVisitGco2')(event.target.value)}
                  min={0}
                  step={0.1}
                />
              </label>
            </div>

            <div className="toggles">
              <label>
                <input
                  type="checkbox"
                  checked={form.usesLazyLoading}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, usesLazyLoading: event.target.checked }))
                  }
                />
                Lazy loading
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={form.usesCodeSplitting}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, usesCodeSplitting: event.target.checked }))
                  }
                />
                Code splitting
              </label>
              <label>
                <input
                  type="checkbox"
                  checked={form.usesGreenHosting}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, usesGreenHosting: event.target.checked }))
                  }
                />
                Green hosting
              </label>
            </div>

            <button type="submit" disabled={loading}>
              {loading ? 'Выполняется аудит...' : 'Запустить эко-аудит'}
            </button>
          </form>
        </section>

        <section className="panel results-panel">
          <h2>Результаты анализа</h2>
          {error && <p className="error">{error}</p>}
          {!result ? (
            <p className="placeholder">Заполните форму и запустите аудит для формирования отчёта.</p>
          ) : (
            <>
              <div className={`score ${ecoTone}`}>
                <div>
                  <p className="small">Eco Score</p>
                  <p className="score-value">{result.ecoScore}</p>
                </div>
                <div>
                  <p className="small">Класс</p>
                  <p className="score-class">{result.ecoClass}</p>
                </div>
                <div>
                  <p className="small">Годовые выбросы</p>
                  <p className="score-year">{result.estimatedYearKg} кг CO2e</p>
                </div>
              </div>

              <div className="chart-wrap">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#33415533" />
                    <XAxis dataKey="name" stroke="#94a3b8" />
                    <YAxis stroke="#94a3b8" />
                    <Tooltip />
                    <Bar dataKey="score" radius={[8, 8, 0, 0]}>
                      {chartData.map((entry) => (
                        <Cell
                          key={entry.key}
                          fill={entry.score >= 80 ? '#22c55e' : entry.score >= 60 ? '#f59e0b' : '#ef4444'}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              <div className="recommendations">
                {result.recommendations.map((item) => (
                  <article key={`${item.priority}-${item.title}`}>
                    <p className={`priority ${item.priority}`}>{priorityLabel[item.priority]}</p>
                    <h3>{item.title}</h3>
                    <p>{item.details}</p>
                  </article>
                ))}
              </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}

export default App
