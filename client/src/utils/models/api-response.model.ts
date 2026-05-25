// Format generique d'une reponse API quand le backend renvoie un wrapper.
// T represente le type exact de data: ApiResponse<User>, ApiResponse<Company[]>, etc.
export interface ApiResponse<T = unknown> {
    data: T
    message?: string
    success: boolean
}
