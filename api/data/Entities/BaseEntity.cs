// Fichier backend: .\api\data\Entities\BaseEntity.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System;
using System.Collections.Generic;
using System.ComponentModel.DataAnnotations;
using System.Linq;
using System.Text.Json.Serialization;
using System.Threading.Tasks;

namespace api.data.Entities
{
     // Classe de base commune a presque toutes les entites.
     // Elle donne les champs techniques: Id, dates, suppression logique.
     public class BaseEntity
    {
        // Cle primaire de la table.
        [Key]
        public int Id { get; set; }

        // Date de creation.
        public DateTime CreatedAt { get; set; }

        // Date de derniere modification.
        public DateTime? UpdatedAt { get; set; }

        // Date de suppression logique. Ignoree dans le JSON envoye au client.
        [JsonIgnore]
        public DateTime? DeletedAt { get; set; }

        // Enable = false signifie "supprime/desactive" sans effacer la ligne SQL.
        [JsonIgnore]
        public bool Enable { get; set; } = true;
    }
}
