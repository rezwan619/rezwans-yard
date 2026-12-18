import Hero from './components/Hero'
import Stats from './components/Stats'
import WorksGallery from './components/works/WorksGallery'
import Impact from './components/Impact'
import Process from './components/Process'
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
      <div id="process">
        <Process />
      </div>
      <Footer />
    </main>
  )
}
