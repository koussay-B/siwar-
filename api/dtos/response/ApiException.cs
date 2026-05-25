// Fichier backend: .\api\dtos\response\ApiException.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.



namespace api.dtos.response
{
    public class ApiException
    {
        public int StatusCode { get; set; }
        public string Message { get; set; }
        public string Details { get; set; }

        public ApiException(int statusCode, string message, string details)
        {
            StatusCode = statusCode;
            Message = message;
            Details = details;
        }
    }
}