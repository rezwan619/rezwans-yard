import Hero from './components/Hero'
import Stats from './components/Stats'
import WorksGallery from './components/works/WorksGallery'
import Impact from './components/Impact'
import AIDemo from './components/AIDemo'
import Playground from './components/Playground'
import Process from './components/Process'
import BuiltWithClaude from './components/BuiltWithClaude'
import Toolkit from './components/Toolkit'
import Footer from './components/Footer'

export default function App() {
  return (
    <main className="bg-black min-h-screen">
      <Hero />
      <Stats />
      <div id="about">
        <Toolkit />
      </div>
      <WorksGallery />
      <Impact />
      <AIDemo />
      <Playground />
      <div id="process">
        <Process />
      </div>
      <BuiltWithClaude />
      <Footer />
    </main>
  )
}
