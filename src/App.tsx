import Hero from './components/Hero'
import Stats from './components/Stats'
import About from './components/About'
import Works from './components/Works'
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
        <About />
      </div>
      <Works />
      <Impact />
      <AIDemo />
      <Playground />
      <div id="process">
        <Process />
      </div>
      <BuiltWithClaude />
      <div id="toolkit">
        <Toolkit />
      </div>
      <Footer />
    </main>
  )
}
