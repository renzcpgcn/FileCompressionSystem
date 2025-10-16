import { useState } from 'react'
// import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import { Router, Routes, Route } from 'react-router-dom'

import HomePage from './pages/HomePage'
import CompressPage from './pages/CompressPage'
import Sample from './pages/CompressionUtility'

import './App.css'

function App() {
  
  return (
    // <Router>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/compress" element={<CompressPage />} />
        <Route path="/sample" element={<Sample/>} />
      </Routes>
    // </Router>
  );
}

export default App
