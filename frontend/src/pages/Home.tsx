import Navigation from '../components/Navigation'
import ScrollJourney from '../components/ScrollJourney'
import HomepageSections from '../components/HomepageSections'

export default function Home() {
  return (
    <>
      <Navigation />
      <main>
        <ScrollJourney />
        <HomepageSections />
      </main>
    </>
  )
}
