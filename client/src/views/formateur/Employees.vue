<template>
  <!-- Vue de page: .\client\src\views\formateur\Employees.vue. Le template decrit l'ecran affiche par la route. -->
  <div class="space-y-6">

    <!-- Feuille laterale pour inviter un candidat.
         Quand l'invitation reussit, on recharge la page courante. -->
    <AddEmployeeSheet
      v-model:open="isAddOpen"
      @invited="fetchCurrentPage"
    />

    <!-- Feuille de detail utilisateur.
         Elle est reutilisee pour voir le profil ou lancer l'action delete. -->
    <UserDetailsSheet
      v-model:open="isDetailOpen"
      :user="selectedEmp?.source ?? null"
      :show-company="false"
      :allow-actions="false"
      :initial-action="detailAction"
      @deleted="handleUserDeleted"
    />

    <!-- En-tete de page: titre + bouton d'ajout. -->
    <div class="flex items-end justify-between gap-4">
      <div>
        <p class="text-[10px] font-bold uppercase tracking-[0.25em] text-primary/60 mb-1">
          {{ t('formateur.employees.subtitle') }}
        </p>
        <h1 class="text-3xl text-slate-800 tracking-tight text-slate-800">
          {{ t('formateur.employees.title') }}
        </h1>
      </div>
      <Button
        variant="default"
        size="sm"
        @click="isAddOpen = true"
      >
        <UserPlus class="w-4 h-4" /> 
        <span class="hidden sm:block">{{ t('formateur.employees.addCandidat') }}</span>
      </Button>
    </div>

    <div
      v-if="deleteSuccessMessage"
      class="rounded-xl border border-emerald-200 bg-emerald-50 px-5 py-3 text-sm font-semibold text-emerald-700"
    >
      {{ deleteSuccessMessage }}
    </div>

    <!-- Bandeau informatif: explique les permissions du formateur. -->
    <div class="flex items-start gap-2.5 px-3 py-2 rounded-lg border border-blue-200/60 bg-blue-50/50 text-slate-800">
      <Info class="w-3.5 h-3.5 mt-0.5 shrink-0 opacity-80" />
      
      <p class="text-[11px] font-semibold leading-tight tracking-tight">
        {{ t('formateur.employees.permissionBanner') }}
      </p>
    </div>

    <!-- Statistiques rapides calculees depuis les donnees affichees. -->
    <div class="grid grid-cols-2 sm:grid-cols-3 gap-3 ">
      <div class="px-4 py-3 rounded-xl border border-border bg-[#F5F4F2]  flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-[#F5F4F2]  flex items-center justify-center">
          <UsersIcon class="w-4 h-4 text-muted-foreground" />
        </div>
        <div>
          <p class="text-xs text-muted-foreground font-medium">{{ t('formateur.employees.totalUsers') }}</p>
          <p class="text-xl text-slate-800 text-slate-800 leading-none mt-0.5">
            {{ userStore.list.meta?.totalCount ?? '—' }}
          </p>
        </div>
      </div>
      <div class="px-4 py-3 rounded-xl border border-border bg-[#F5F4F2]  flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-[#F5F4F2]  dark:bg-emerald-900/40 flex items-center justify-center">
          <GraduationCap class="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
        </div>
        <div>
          <p class="text-xs text-muted-foreground font-medium">{{ t('users.roles.condidat') }}</p>
          <p class="text-xl text-slate-800 text-slate-800 leading-none mt-0.5">{{ candidatCount }}</p>
        </div>
      </div>
      <div class="px-4 py-3 rounded-xl border border-border bg-[#F5F4F2]  flex items-center gap-3">
        <div class="w-9 h-9 rounded-lg bg-[#F5F4F2]  dark:bg-violet-900/40 flex items-center justify-center">
          <BookOpen class="w-4 h-4 text-violet-600 dark:text-violet-400" />
        </div>
        <div>
          <p class="text-xs text-muted-foreground font-medium">{{ t('users.roles.formateur') }}</p>
          <p class="text-xl text-slate-800 text-slate-800 leading-none mt-0.5">{{ formateurCount }}</p>
        </div>
      </div>
    </div>

    <!-- Recherche texte + filtre par role.
         Ces valeurs declenchent ensuite un fetch pagine dans le script. -->
    <div class="flex flex-wrap gap-3 items-center">
      <div class="relative flex-1 min-w-[200px] max-w-sm">
        <Search class="absolute start-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
        <Input
          v-model="searchQuery"
          :placeholder="t('companyPanel.employees.searchPlaceholder')"
          class="ps-9 h-9"
        />
      </div>
      <Select v-model="roleFilter">
        <SelectTrigger class="w-[180px] h-9">
          <SelectValue :placeholder="t('companyPanel.employees.allRoles')" />
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">{{ t('companyPanel.employees.allRoles') }}</SelectItem>
          <SelectItem :value="UserRole.Formateur">{{ t('users.roles.formateur') }}</SelectItem>
          <SelectItem :value="UserRole.Condidat">{{ t('users.roles.condidat') }}</SelectItem>
        </SelectContent>
      </Select>
    </div>

    <!-- Etat loading: cartes squelette pendant le chargement API. -->
    <div v-if="userStore.list.isLoading" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
      <EmployeeCardShimmer v-for="i in pageSize" :key="i" />
    </div>

    <!-- Etat erreur: affiche si le store list est en status error. -->
    <div
      v-else-if="userStore.list.isError"
      class="rounded-xl border border-destructive/30 bg-destructive/5 px-5 py-4 text-sm text-destructive font-medium"
    >
      {{ t('common.loadError') }}
    </div>

    <!-- Grille principale: chaque UserListItem est transforme en EmployeeCardData. -->
    <div
      v-else-if="mappedEmployees.length > 0"
      class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 "
    >
      <EmployeeCard
        v-for="emp in mappedEmployees"
        :key="emp.id"
        :employee="emp"
        :show-company="false"
      >
        <template #actions>
          <!-- Seuls les candidats ont des actions ici.
               Les formateurs sont affiches en lecture seule. -->
          <DropdownMenu v-if="emp.role === UserRole.Condidat">
            <DropdownMenuTrigger as-child>
              <button
                @click.stop
                class="p-1.5 rounded-lg text-muted-foreground hover:bg-muted transition-colors opacity-0 group-hover:opacity-100 focus:opacity-100 shrink-0"
              >
                <MoreHorizontal class="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" class="w-40">
              <DropdownMenuLabel class="text-xs">{{ t('common.actions') }}</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem class="gap-2 cursor-pointer" @click="openDetail(emp)">
                <Eye class="w-3.5 h-3.5" /> {{ t('users.viewProfile') }}
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                class="gap-2 cursor-pointer text-red-600 focus:text-red-600 focus:bg-red-50 dark:focus:bg-red-950/30"
                @click="openDetail(emp, 'delete')"
              >
                <Trash2 class="w-3.5 h-3.5" /> {{ t('common.delete') }}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </template>
      </EmployeeCard>
    </div>

    <!-- Etat vide: aucune donnee apres filtres/recherche. -->
    <EmptyData
      v-else-if="userStore.list.hasData"
      :icon="UsersIcon"
      :title="t('companyPanel.employees.emptyTitle')"
      :description="t('companyPanel.employees.emptyDesc')"
    >
      <button
        v-if="searchQuery || roleFilter !== 'all'"
        @click="clearFilters"
        class="flex items-center gap-2 px-4 py-2 rounded-lg border border-border text-sm font-semibold text-slate-800 hover:bg-muted/50 transition-colors mt-2"
      >
        <X class="w-3.5 h-3.5" /> {{ t('common.clearFilters') }}
      </button>
    </EmptyData>

    <!-- Pied de liste: compteur | pagination | choix du nombre par page. -->
    <div v-if="userStore.list.meta" class="grid grid-cols-3 items-center gap-2">
      <p class="text-xs text-muted-foreground">
        {{ t('common.showing') }} {{ mappedEmployees.length }}
        {{ t('common.of') }} {{ userStore.list.meta.totalCount }}
        {{ t('formateur.employees.title').toLowerCase() }}
      </p>
      <div class="flex justify-center">
        <AppPaginator
          v-if="userStore.list.meta.totalPages > 1"
          :page="userStore.list.meta.currentPage"
          :pages="userStore.list.meta.totalPages"
          @page-change="currentPage = $event"
        />
      </div>
      <div class="flex justify-end">
        <Select
          :model-value="String(pageSize)"
          @update:model-value="(v) => { if (v) { pageSize = parseInt(v as string); resetPage() } }"
        >
          <SelectTrigger
            class="h-8 w-[110px] text-xs font-semibold bg-background border-border hover:border-foreground/30 transition-colors"
          >
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem v-for="s in PAGE_SIZES" :key="s" :value="String(s)">
              {{ s }} {{ t('pagination.perPage') }}
            </SelectItem>
          </SelectContent>
        </Select>
      </div>
    </div>

  </div>
</template>

<script setup lang="ts">
// Script setup de la vue: declare l'etat reactif, les computed et les actions utilisees par le template.
import { ref, computed, watch, onMounted } from 'vue'
import { watchDebounced } from '@vueuse/core'
import { Input } from '@/components/ui/input'
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select'
import { DropdownMenu, DropdownMenuTrigger, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator } from '@/components/ui/dropdown-menu'
import AppPaginator     from '@/components/common/AppPaginator.vue'
import EmptyData        from '@/components/common/EmptyData.vue'
import EmployeeCard, { type EmployeeCardData } from '@/components/employee/EmployeeCard.vue'
import EmployeeCardShimmer from '@/components/employee/EmployeeCardShimmer.vue'
import AddEmployeeSheet    from '@/components/company/AddEmployeeSheet.vue'
import UserDetailsSheet    from '@/components/user/UserDetailsSheet.vue'
import { useLocale }    from '@/composables/useLocale'
import { useTableQuery, VALID_SIZES as PAGE_SIZES } from '@/composables/useTableQuery'
import { useUserStore } from '@/store/userStore'
import type { UserListItem } from '@utils/models'
import {
  Search, UserPlus, MoreHorizontal, Trash2, X,
  Users as UsersIcon, Info, GraduationCap, BookOpen,
  Eye,
} from 'lucide-vue-next'
import { UserRole } from '@/utils/roles'
import Button from '@/components/ui/button/Button.vue'

const { t } = useLocale()

// useTableQuery synchronise page/size/search avec les query params de l'URL.
// Exemple: ?page=2&size=10&search=amine
const { page: currentPage, size: pageSize, search: searchQuery, resetPage } = useTableQuery()

// Filtre local par role. "all" signifie aucun filtre role envoye a l'API.
const roleFilter = ref('all')

// Store utilisateurs: expose list.fetchPage, list.currentItems, meta, etc.
const userStore  = useUserStore()

// Mapping des donnees API vers le format attendu par EmployeeCard.

interface Employee extends EmployeeCardData {
  // On garde l'objet source complet pour l'envoyer a UserDetailsSheet.
  source: UserListItem
}

/**
 * Transforme un utilisateur API en donnees de carte.
 *
 * Cette couche d'adaptation evite que EmployeeCard depende directement du
 * modele backend UserListItem.
 */
function toCardData(u: UserListItem): Employee {
  return {
    id:       u.id,
    name:     u.userName,
    email:    u.email,
    // Initiales: on prend les premieres lettres du nom, en majuscule.
    initials: u.userName.split(' ').filter(Boolean).map(n => n[0]).join('').toUpperCase().slice(0, 2),
    role:     u.role as UserRole,
    active:   u.isActive,
    imageUrl: u.imageUrl,
    company:  u.companyName ?? '',
    source:   u,
  }
}

// Liste affichee par le template, recalculée quand currentItems change.
const mappedEmployees = computed<Employee[]>(() => userStore.list.currentItems.map(toCardData))

// Statistiques calculees sur la page courante.
// Attention: ce ne sont pas des totaux globaux serveur, seulement les cartes affichees.
const candidatCount  = computed(() => mappedEmployees.value.filter(e => e.role === UserRole.Condidat).length)
const formateurCount = computed(() => mappedEmployees.value.filter(e => e.role === UserRole.Formateur).length)

// Chargement des donnees.

/**
 * Charge la page courante avec les filtres actifs.
 *
 * Les valeurs undefined ne sont pas envoyees comme vrais filtres au backend.
 */
async function fetchCurrentPage() {
  await userStore.list.fetchPage({
    pageNumber:     currentPage.value,
    pageSize:       pageSize.value,
    search:         searchQuery.value || undefined,
    role:           roleFilter.value !== 'all' ? roleFilter.value : undefined,
    includeCompany: false,
    orderBy:        'username',
  })
}

// Chargement initial quand la vue est montee.
onMounted(fetchCurrentPage)

// Si la page ou la taille change, on recharge immediatement.
watch([currentPage, pageSize], fetchCurrentPage)

// Recherche debouncee: on attend 350ms apres la frappe avant de charger.
// Cela evite un appel API a chaque caractere tape.
watchDebounced(searchQuery, () => {
  if (currentPage.value > 1) resetPage()
  else fetchCurrentPage()
}, { debounce: 350 })

// Quand le role change, on revient page 1 ou on recharge la page courante.
watch(roleFilter, () => {
  if (currentPage.value > 1) resetPage()
  else fetchCurrentPage()
})

// Protection: si une suppression reduit le nombre de pages, on ramene la page
// courante dans la limite disponible.
watch(() => userStore.list.meta?.totalPages, (max) => {
  if (max && currentPage.value > max) currentPage.value = max
})

// Etat UI local.

// Controle l'ouverture de la feuille d'ajout.
const isAddOpen    = ref(false)

// Controle l'ouverture de la feuille de detail.
const isDetailOpen = ref(false)

// Utilisateur actuellement selectionne.
const selectedEmp  = ref<Employee | null>(null)

// Action initiale transmise a UserDetailsSheet, par exemple ouvrir directement
// le mode suppression.
const detailAction = ref<'delete' | null>(null)
const deleteSuccessMessage = ref<string | null>(null)

/** Vide les filtres de recherche et de role. */
function clearFilters() {
  searchQuery.value = ''
  roleFilter.value  = 'all'
  resetPage()
}

// Quand la feuille de detail se ferme, on nettoie l'action initiale.
watch(isDetailOpen, (open) => {
  if (!open) detailAction.value = null
})

/** Ouvre la feuille de detail pour un employe donne. */
function openDetail(emp: Employee, action: 'delete' | null = null) {
  selectedEmp.value = emp
  detailAction.value = action
  isDetailOpen.value = true
}

/**
 * Apres suppression:
 * - on vide la selection,
 * - on retire l'utilisateur de la page courante,
 * - puis on refetch pour rester synchronise avec le backend.
 */
async function handleUserDeleted(id: number) {
  selectedEmp.value = null
  deleteSuccessMessage.value = t('users.deleteSuccess')
  userStore.list.removeFromCurrentPage(id)
  userStore.list.reset()
  await fetchCurrentPage()
}
</script>
