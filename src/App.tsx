import { Route, Routes } from "react-router-dom";
import AddLure from "./screen/AddLure";
import Home from "./screen/Home";
import LureDetail from "./screen/LureDetail";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/add" element={<AddLure />} />
      <Route path="/lure/:id" element={<LureDetail />} />
    </Routes>
  );
}

export default App;
