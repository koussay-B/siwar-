// Fichier backend: .\api\data\Repositories\BaseRepository.cs
// Commentaire pedagogique: ce fichier fait partie de l'API ASP.NET Core.

using System.Linq.Expressions;
using api.data.Entities;
using api.Helper;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.ChangeTracking;

namespace api.data.Repositories
{
    // Repository generique pour les operations communes a toutes les entites.
    // TEntity doit heriter de BaseEntity pour avoir Id, Enable, CreatedAt, etc.
    public class BaseRepository<TEntity>(ApplicationContext dbContextFactory) : IBaseRepository<TEntity> where TEntity : BaseEntity
    {
        // DbContext EF Core utilise pour acceder aux tables.
        protected readonly ApplicationContext _dbContext = dbContextFactory;

        // Retourne toutes les entites actives.
        public virtual async Task<IList<TEntity>> GetAll()
        {
            return await _dbContext.Set<TEntity>()
                .Where(x => x.Enable)
                .ToListAsync();
        }

        // Ajoute plusieurs entites en une seule transaction.
        public async Task<IEnumerable<TEntity>> InsertMany(IEnumerable<TEntity> entities)
        {
            // Protection: on refuse une collection null.
            ArgumentNullException.ThrowIfNull(entities);

            if (!entities.Any())
            {
                // Rien a inserer: on retourne une liste vide.
                return [];
            }

            // Transaction = tout reussit ou tout est annule.
            using var transaction = await _dbContext.Database.BeginTransactionAsync();
            try
            {
                var utcNow = DateTime.UtcNow;

                foreach (var entity in entities)
                {
                    if (entity == null)
                        throw new ArgumentException("Entity cannot be null.", nameof(entities));

                    // Si CreatedAt n'a pas ete fourni, on met maintenant.
                    if (entity.CreatedAt == default)
                        entity.CreatedAt = utcNow;

                    // Par convention, une nouvelle entite est active.
                    entity.Enable = true;
                    entity.UpdatedAt ??= utcNow;
                }

                // AddRangeAsync prepare l'insertion de toutes les entites.
                await _dbContext.Set<TEntity>().AddRangeAsync(entities);
                await _dbContext.SaveChangesAsync();
                await transaction.CommitAsync();

                return entities;
            }
            catch (DbUpdateException ex)
            {
                // Erreur base de donnees: on annule la transaction.
                await transaction.RollbackAsync();
                throw new InvalidOperationException(
                    $"Failed to save entities due to a database error: {ex.InnerException?.Message ?? ex.Message}", ex);
            }
            catch (Exception ex)
            {
                // Toute autre erreur annule aussi la transaction.
                await transaction.RollbackAsync();
                throw new InvalidOperationException("An unexpected error occurred while saving entities.", ex);
            }
        }

        // Charge une entite active par id.
        public virtual async Task<TEntity?> Get(int id)
        {
            return await _dbContext.Set<TEntity>()
                .Where(x => x.Enable)
                .FirstOrDefaultAsync(x => x.Id.Equals(id));
        }

        // Cree une entite puis sauvegarde directement en base.
        public async Task<TEntity> Create(TEntity obj)
        {
            EntityEntry<TEntity> newObj = await _dbContext.Set<TEntity>().AddAsync(obj);
            newObj.Entity.CreatedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync();
            return newObj.Entity;
        }

        // Met a jour une entite existante.
        public async Task<TEntity> Update(TEntity obj)
        {
            EntityEntry<TEntity> newObj = _dbContext.Set<TEntity>().Update(obj);
            newObj.Entity.UpdatedAt = DateTime.UtcNow;
            await _dbContext.SaveChangesAsync();
            return newObj.Entity;
        }

        // Soft delete: on ne supprime pas physiquement, on met Enable = false.
        public async Task Delete(int id)
        {
            TEntity? obj = await _dbContext.Set<TEntity>().FirstOrDefaultAsync(x => x.Id.Equals(id));
            if (obj != null)
            {
                obj.DeletedAt = DateTime.UtcNow;
                obj.Enable = false;
                await _dbContext.SaveChangesAsync();
            }
        }

        // Retourne une requete IQueryable pour composer des filtres ailleurs.
        public IQueryable<TEntity> GetAllAsQueryable()
        {
            return _dbContext.Set<TEntity>()
                .Where(x => x.Enable)
                .AsQueryable();
        }

        // Methode commune pour recherche + tri + pagination.
        public async Task<PaginatedResult<TEntity>> GetPaged(
            QueryParams queryParams,
            Func<IQueryable<TEntity>, string, IQueryable<TEntity>>? searchFilter = null)
        {
            var query = GetAllAsQueryable();

            // Applique la recherche si le caller a fourni une fonction de filtre.
            if (!string.IsNullOrWhiteSpace(queryParams.Search) && searchFilter != null)
                query = searchFilter(query, queryParams.Search.Trim());

            // Tri dynamique:
            // on cherche une propriete par son nom texte, par exemple "Name".
            if (!string.IsNullOrWhiteSpace(queryParams.SortBy))
            {
                var property = typeof(TEntity).GetProperty(
                    queryParams.SortBy,
                    System.Reflection.BindingFlags.IgnoreCase |
                    System.Reflection.BindingFlags.Public |
                    System.Reflection.BindingFlags.Instance);

                if (property != null)
                {
                    // Expression Tree: construit e => e.Propriete pour EF Core.
                    var param = Expression.Parameter(typeof(TEntity), "e");
                    var member = Expression.Property(param, property);
                    var converted = Expression.Convert(member, typeof(object));
                    var keySelector = Expression.Lambda<Func<TEntity, object>>(converted, param);

                    query = queryParams.SortDesc
                        ? query.OrderByDescending(keySelector)
                        : query.OrderBy(keySelector);
                }
                else
                {
                    // Si la propriete n'existe pas, on trie par Id.
                    query = query.OrderBy(e => e.Id);
                }
            }
            else
            {
                query = query.OrderBy(e => e.Id);
            }

            // PaginationHelper execute la requete et calcule les meta de pagination.
            return await PaginationHelper.CreateAsync(query, queryParams.PageNumber, queryParams.PageSize);
        }
    }
}
