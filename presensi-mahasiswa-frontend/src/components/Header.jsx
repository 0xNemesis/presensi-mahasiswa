import { memo } from 'react'

const Header = memo(function Header({ judul }) {
  return (
    <header className="header">
      <h1>{judul}</h1>
    </header>
  )
})

export default Header
