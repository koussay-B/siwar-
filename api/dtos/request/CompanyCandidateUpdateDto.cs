using System.ComponentModel.DataAnnotations;

namespace api.DTOs.request
{
    public class CompanyCandidateUpdateDto
    {
        [Required]
        [MinLength(3)]
        public required string UserName { get; set; }

        [Required]
        [EmailAddress]
        public required string Email { get; set; }

        public bool IsActive { get; set; } = true;
    }
}
