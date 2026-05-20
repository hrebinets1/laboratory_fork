import Link from 'next/link'
 
function Home() {
  return (
    <ul>
      <li>
        <Link href="/">Home</Link>
      </li>
      <li>
        <Link href="/page_exp">Page Experiment Example</Link>
      </li>
      <li>
        <Link href="/page_test">Page Experiment Test</Link>
      </li>
      <li>
        <Link href="/page_new_exp">Page New Experiment</Link>
      </li>
    </ul>
  )
}
 
export default Home