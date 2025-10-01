import React, { useEffect, useState } from "react";

const base = import.meta.env.VITE_BASE_URL || "/";

const MesEmprunts = ({ user }) => {
  const [emprunts, setEmprunts] = useState([]);
  const [resolvedUserId, setResolvedUserId] = useState(null);

  // 1) Résoudre l'userId : soit depuis la prop, soit en fallback via /api/session
  useEffect(() => {
    const propId = user?.id ?? user?.user?.id ?? null;
    if (propId) {
      setResolvedUserId(propId);
      return;
    }
    // Fallback: aller chercher la session côté back
    fetch(base + "api/session", { credentials: "include" })
      .then((res) => (res.status === 200 ? res.json() : null))
      .then((data) => {
        if (data?.user?.id) setResolvedUserId(data.user.id);
      })
      .catch(() => {});
  }, [user]);

  // 2) Charger les emprunts une fois qu'on a l'id
  useEffect(() => {
    if (!resolvedUserId) return;

    fetch(base + "api/emprunts/utilisateur/" + resolvedUserId, {
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => setEmprunts(data))
      .catch((err) => console.error("Erreur:", err));
  }, [resolvedUserId]);

  const handleRetour = (idEmprunt) => {
    if (!resolvedUserId) return;
    fetch(base + "api/emprunts/" + idEmprunt + "/retour", {
      method: "PATCH",
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        alert(data.message || "Livre retourné");
        // recharger la liste
        return fetch(base + "api/emprunts/utilisateur/" + resolvedUserId, {
          credentials: "include",
        })
          .then((res) => res.json())
          .then((data) => setEmprunts(data));
      })
      .catch((err) => console.error("Erreur:", err));
  };

  if (!resolvedUserId) {
    return <p>Vous devez être connecté pour voir vos emprunts.</p>;
  }

  return (
    <div className="container">
      <h2>Mes emprunts</h2>
      {emprunts.length > 0 ? (
        <table>
          <thead>
            <tr>
              <th>Titre</th>
              <th>Auteur</th>
              <th>Date emprunt</th>
              <th>Date retour prévue</th>
              <th>Date retour effective</th>
              <th>Statut</th>
              <th>Action</th>
            </tr>
          </thead>
          <tbody>
            {emprunts.map((e) => (
              <tr key={e.id_emprunt}>
                <td>{e.titre}</td>
                <td>{e.auteur}</td>
                <td>{new Date(e.date_emprunt).toLocaleDateString()}</td>
                <td>{new Date(e.date_retour_prevue).toLocaleDateString()}</td>
                <td>
                  {e.date_retour_effective
                    ? new Date(e.date_retour_effective).toLocaleDateString()
                    : "-"}
                </td>
                <td>
                  {e.date_retour_effective
                    ? "Rendu"
                    : new Date(e.date_retour_prevue) < new Date()
                    ? "En retard"
                    : "En cours"}
                </td>
                <td>
                  {!e.date_retour_effective && (
                    <button onClick={() => handleRetour(e.id_emprunt)}>
                      Retourner
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>Vous n'avez aucun emprunt.</p>
      )}
    </div>
  );
};

export default MesEmprunts;
