import { Link } from "react-router-dom";

function Navbar() {
  return (
    <header id="header">

      <div id="logo">
        <Link to="/">
          <img
            src="https://plus.unsplash.com/premium_photo-1664472607092-2f28b4b14b55?q=80&w=2080&auto=format&fit=crop"
            alt="Online Bakery Logo"
          />
        </Link>
      </div>

      <div className="text">
        <Link to="/menu">Products</Link>
      </div>

      <div className="text">
        Industries
      </div>

      <div className="text">
        Customers
      </div>

      <div className="text">
        Learning
      </div>

      <div className="text">
        Support
      </div>

      <div className="text" id="tex">
        More
      </div>

      <div id="contact">
        <p><u>Contact Us</u></p>
        <p>9406771889</p>
      </div>

      <div className="icons">
        Search
      </div>

      <div className="icons">
        Phone
      </div>

      <div id="login">
        <Link to="/login">
          <p>Login</p>
        </Link>
      </div>

      <div id="try">
        Location
      </div>

    </header>
  );
}

export default Navbar;