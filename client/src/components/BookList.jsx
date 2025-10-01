import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import "./../styles/booklist.css";

const BookList = () => {
  const navigate = useNavigate();
  const [books, setBooks] = useState([]);
  const [userRole, setUserRole] = useState("");
  const [user, setUser] = useState(null);
  const base = import.meta.env.VITE_BASE_URL || "/";

  useEffect(() => {
  // Récupération des livres
  fetch(base + 'api/books', {
    credentials: 'include'
  })
    .then(response => response.json())
    .then(data => setBooks(data))
    .catch(error => console.error('Erreur:', error))

  // Récupération de la session utilisateur
  fetch(base + 'api/session', {
    credentials: 'include'
  })
    .then(response => {
      if (response.status === 200) return response.json()
      else throw new Error("Account not found")
    })
    .then(data => {
      // on garde l'objet complet user pour avoir l'id et le role
      setUser(data.user)
    })
    .catch(error => {
      setUser(null) // pas connecté
    })
}, [])


  const handleAddBook = () => {
    navigate("/add_book");
  };

  const handleHome = () => {
    navigate("/");
  };

  const handleBorrow = (bookId) => {
  if (!user) {
    alert('Vous devez être connecté pour emprunter un livre');
    return;
  }
  fetch(base+'api/emprunts', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    credentials: 'include',
    body: JSON.stringify({
      id_utilisateur: user.id, // on récupère l'id de la session
      id_livre: bookId
    })
  })
  .then(res => res.json())
  .then(data => {
    alert(data.message || 'Emprunt effectué');
    // recharger les livres pour mettre à jour les statuts
    return fetch(base+'api/books', {credentials: 'include'})
      .then(r=>r.json())
      .then(data=>setBooks(data));
  })
  .catch(err => {
    console.error(err);
    alert('Erreur lors de l’emprunt');
  });
};


  return (
    <div className="container">
      <h2>Liste des Livres - Librairie XYZ</h2>
      {books.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Image</th>
              <th>Titre</th>
              <th>Auteur</th>
              <th>Date de publication</th>
              <th>Statut</th>
              <th>Détails</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {books.map((book) => (
              <tr key={book.id}>
                <td>
                  <img
                    className="book-image"
                    src={book.photo_url}
                    alt={book.titre}
                  />
                </td>
                <td>{book.titre}</td>
                <td>{book.auteur}</td>
                <td>{book.date_publication}</td>
                <td>{book.statut}</td>
                <td>
                  <a href={`${base}book/${book.id}`}>Voir les détails</a>
                </td>
                <td>
                  {user && book.statut === 'disponible' && (
                    <button onClick={() => handleBorrow(book.id)}>Emprunter</button>
                    )}
                  {(!user || book.statut !== "disponible") && <span>Livre déjà emprunté.</span>}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Erreur lors de la récupération des livres.</p>
      )}
        {user?.role === 'admin' && (
        <button onClick={handleAddBook}>Ajouter un livre</button>
        )}
      <button onClick={handleHome}>Retour à l'accueil</button>
    </div>
  );
};

export default BookList;
