// Fichier backend: .\api\data\Entities\Enums.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System;
using api.data.Entities;

namespace api.data.Entities
{
    // Enums = listes de valeurs autorisees.
    // Le frontend recoit ces valeurs sous forme de texte grace a JsonStringEnumConverter.

    // Type de question:
    // QCU = une seule reponse, QCM = plusieurs reponses, TrueFalse = vrai/faux.
    public enum QuestionType
    {
        QCU = 0,
        QCM = 1,
        TrueFalse = 2
    }

    // Niveau de difficulte d'une question.
    public enum ComplexityLevel
    {
        Beginner = 0,
        Intermediate = 1,
        Advanced = 2,
        Expert = 3
    }

    // Methode de calcul du score.
    public enum ScoringMode
    {
        SumWeighted = 0,
        Average = 1,
        Percentage = 2
    }

    // Cycle de vie d'un questionnaire.
    public enum QuestionnaireStatus
    {
        Draft = 0,
        Published = 1,
        Archived = 2
    }

    // Cycle de validation d'une entreprise.
    public enum CompanyStatus
    {
        Pending = 0,
        Approved = 1,
        Rejected = 2
    }

    // Cycle de vie d'une campagne.
    public enum CampaignStatus
    {
        Draft = 0,
        Scheduled = 1,
        Active = 2,
        Closed = 3,
        Archived = 4
    }

    // Etat d'une tentative de test.
    public enum AttemptStatus
    {
        InProgress = 0,
        Submitted = 1,
        TimedOut = 2,
        Abandoned = 3
    }

    // Etat d'un candidat dans une campagne.
    public enum CampaignCandidateStatus
    {
        Invited = 0,
        InProgress = 1,
        Completed = 2,
        Expired = 3,
        Withdrawn = 4
    }
}
