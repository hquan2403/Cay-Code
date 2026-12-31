import { Component, lazy, Suspense, useEffect, type ReactNode } from 'react'
import { MotionConfig } from 'motion/react'
import { HashRouter, Navigate, Outlet, Route, Routes, useLocation, useParams } from 'react-router'
import Layout from './components/Layout.tsx'
import { RewardProvider } from './components/Reward.tsx'
import { courseById, courses, lessonById } from './content/index.ts'
import { useCourse } from './lib/useCourse.ts'
import { useShallow } from 'zustand/react/shallow'
import { applyLook } from './lib/look.ts'
import { useStore } from './store.ts'
import Home from './pages/Home.tsx'
import Roadmap from './pages/Roadmap.tsx'
import Problems from './pages/Problems.tsx'
import Projects from './pages/Projects.tsx'
import Profile from './pages/Profile.tsx'
import Shop from './pages/Shop.tsx'
import Quiz from './pages/Quiz.tsx'
import Cards from './pages/Cards.tsx'
import NotFound from './pages/NotFound.tsx'

const CodeLessonPage = lazy(() => import('./pages/CodeLesson.tsx'))
const Systems = lazy(() => import('./pages/Systems.tsx'))
const Playground = lazy(() => import('./pages/Playground.tsx'))

const Loading = () => <div className="grid h-full place-items-center text-mute">Đang mở trình soạn thảo...</div>

function LessonRoute() {
  const { id = '' } = useParams()
  const lesson = lessonById.get(id)
  if (!lesson) return <NotFound />
  if (lesson.type === 'cards') return <Cards key={id} lesson={lesson} />
  return lesson.type === 'quiz' ? <Quiz key={id} lesson={lesson} /> : <CodeLessonPage key={id} lesson={lesson} />
}

/** Trang chủ, lộ trình, bài tập, dự án của một ngôn ngữ. Đổi ngôn ngữ thì dựng lại từ đầu để không sót bộ lọc cũ. */
function CourseRoute() {
  const { course = '' } = useParams()
  const { pathname, search } = useLocation()
  // Đường dẫn cũ, từ hồi chưa chia ngôn ngữ
  if (/^\/(lo-trinh|bai-tap|du-an)$/.test(pathname)) return <Navigate to={`/${courses[0].id}${pathname}${search}`} replace />
  return courseById.has(course) ? <Outlet key={course} /> : <NotFound />
}
const Start = () => <Navigate to={`/${useCourse().id}`} replace />

function ScrollTop() {
  const { pathname } = useLocation()
  useEffect(() => {
    document.getElementById('page')?.scrollTo(0, 0)
  }, [pathname])
  return null
}

class ErrorBoundary extends Component<{ children: ReactNode }, { error?: Error }> {
  state: { error?: Error } = {}
  static getDerivedStateFromError = (error: Error) => ({ error })
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div role="alert" className="grid h-full place-content-center justify-items-center gap-3 p-6 text-center">
        <h1 className="text-2xl font-extrabold">Trang gặp lỗi</h1>
        <p className="text-mute">Tiến độ của bạn vẫn còn nguyên. {this.state.error.message}</p>
        <div className="flex gap-3">
          <button className="btn btn-brand" onClick={() => location.reload()}>Tải lại trang</button>
          <button className="btn btn-quiet" onClick={() => { location.hash = '#/'; location.reload() }}>Về trang chủ</button>
        </div>
      </div>
    )
  }
}

export default function App() {
  const [theme, skin, codeFont, pageFont] = useStore(useShallow((s) => [s.theme, s.skin, s.codeFont, s.pageFont]))
  useEffect(() => applyLook({ theme, skin, codeFont, pageFont }), [theme, skin, codeFont, pageFont])
  return (
    <MotionConfig reducedMotion="user">
      <HashRouter>
        <ErrorBoundary>
        <RewardProvider>
          <ScrollTop />
          <Layout>
            <Suspense fallback={<Loading />}>
              <Routes>
                <Route path="/" element={<Start />} />
                <Route path="/:course" element={<CourseRoute />}>
                  <Route index element={<Home />} />
                  <Route path="lo-trinh" element={<Roadmap />} />
                  <Route path="bai-tap" element={<Problems />} />
                  <Route path="du-an" element={<Projects />} />
                  <Route path="he-thong" element={<Systems />} />
                </Route>
                <Route path="/hoc/:id" element={<LessonRoute />} />
                <Route path="/sandbox" element={<Playground />} />
                <Route path="/thanh-tich" element={<Profile />} />
                <Route path="/cua-hang" element={<Shop />} />
                <Route path="*" element={<NotFound />} />
              </Routes>
            </Suspense>
          </Layout>
        </RewardProvider>
        </ErrorBoundary>
      </HashRouter>
    </MotionConfig>
  )
}
