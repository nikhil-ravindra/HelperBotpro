import { Suspense, lazy } from 'react'
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from 'react-router-dom'

// The Streamlit build is served from a sub-path, so it routes with #/ instead of real paths
const Router = import.meta.env.VITE_HASH_ROUTER ? HashRouter : BrowserRouter
import { StoreProvider } from './lib/store'
import ElderLayout from './pages/elder/ElderLayout'
import Home from './pages/elder/Home'
import { ElderScreenSkeleton } from './components/ui'
import { DashboardSkeleton } from './pages/family/skeletons'

// Elder screens other than Home load on demand so the first open is fast on cheap phones
const LanguagePicker = lazy(() => import('./pages/elder/LanguagePicker'))
const Talk = lazy(() => import('./pages/elder/Talk'))
const Medicines = lazy(() => import('./pages/elder/Medicines'))
const MedicineDetail = lazy(() => import('./pages/elder/Medicines').then((m) => ({ default: m.MedicineDetail })))
const People = lazy(() => import('./pages/elder/People'))
const Fun = lazy(() => import('./pages/elder/Fun'))
const Radio = lazy(() => import('./pages/elder/Fun').then((m) => ({ default: m.Radio })))
const Games = lazy(() => import('./pages/elder/Games'))
const GamePlay = lazy(() => import('./pages/elder/Games').then((m) => ({ default: m.GamePlay })))
const Settings = lazy(() => import('./pages/elder/Settings'))
const Sos = lazy(() => import('./pages/elder/Sos'))

const FamilyLogin = lazy(() => import('./pages/family/Login'))
const FamilyLayout = lazy(() => import('./pages/family/FamilyLayout'))
const Today = lazy(() => import('./pages/family/Today'))
const FamilyMedicines = lazy(() => import('./pages/family/Medicines'))
const Insights = lazy(() => import('./pages/family/Insights'))
const Messages = lazy(() => import('./pages/family/Messages'))
const MemoryBook = lazy(() => import('./pages/family/MemoryBook'))
const ContactsSettings = lazy(() => import('./pages/family/ContactsSettings'))
const DoctorShare = lazy(() => import('./pages/family/DoctorShare'))
const WeeklyReport = lazy(() => import('./pages/family/WeeklyReport'))
const DoctorView = lazy(() => import('./pages/doctor/DoctorView'))
const Landing = lazy(() => import('./pages/Landing'))
const Login = lazy(() => import('./pages/Login'))
const FamilyHome = lazy(() => import('./pages/family/FamilyHome'))
const MessagesTab = lazy(() => import('./pages/elder/MessagesTab'))
const News = lazy(() => import('./pages/elder/News'))
const Trivia = lazy(() => import('./pages/elder/Trivia'))
const About = lazy(() => import('./pages/About'))

const elder = (el: React.ReactNode) => <Suspense fallback={<ElderScreenSkeleton />}>{el}</Suspense>
const dash = (el: React.ReactNode) => <Suspense fallback={<DashboardSkeleton />}>{el}</Suspense>

export default function App() {
  return (
    <StoreProvider>
      <Router>
        <Routes>
          <Route path="/" element={dash(<Login />)} />
          <Route path="/project" element={dash(<Landing />)} />
          <Route path="/about" element={dash(<About />)} />
          <Route path="/app" element={<ElderLayout />}>
            <Route index element={<Home />} />
            <Route path="language" element={elder(<LanguagePicker />)} />
            <Route path="talk" element={elder(<Talk />)} />
            <Route path="medicines" element={elder(<Medicines />)} />
            <Route path="medicines/:id" element={elder(<MedicineDetail />)} />
            <Route path="people" element={elder(<People />)} />
            <Route path="calls" element={elder(<People />)} />
            <Route path="messages" element={elder(<MessagesTab />)} />
            <Route path="news" element={elder(<News />)} />
            <Route path="trivia" element={elder(<Trivia />)} />
            <Route path="fun" element={elder(<Fun />)} />
            <Route path="radio" element={elder(<Radio />)} />
            <Route path="games" element={elder(<Games />)} />
            <Route path="games/:game" element={elder(<GamePlay />)} />
            <Route path="settings" element={elder(<Settings />)} />
            <Route path="sos" element={elder(<Sos />)} />
          </Route>
          <Route path="/family/login" element={dash(<FamilyLogin />)} />
          <Route path="/family/report" element={dash(<WeeklyReport />)} />
          <Route path="/family" element={dash(<FamilyLayout />)}>
            <Route index element={dash(<FamilyHome />)} />
            <Route path="today" element={dash(<Today />)} />
            <Route path="medicines" element={dash(<FamilyMedicines />)} />
            <Route path="insights" element={dash(<Insights />)} />
            <Route path="messages" element={dash(<Messages />)} />
            <Route path="memory-book" element={dash(<MemoryBook />)} />
            <Route path="contacts" element={dash(<ContactsSettings />)} />
            <Route path="doctor-link" element={dash(<DoctorShare />)} />
          </Route>
          <Route path="/doctor/:token" element={dash(<DoctorView />)} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </StoreProvider>
  )
}
