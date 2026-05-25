<template>
  <!-- Vue de page: .\client\src\views\auth\Register.vue. Le template decrit l'ecran affiche par la route. -->
  <Card class="w-full max-w-md border-none shadow-none bg-transparent">
    <CardHeader class="space-y-1 text-center pb-8">
      <CardTitle class="text-3xl font-bold tracking-tight">{{ t('auth.register.title') }}</CardTitle>
      <CardDescription class="text-muted-foreground">
        {{ t('auth.register.description') }}
      </CardDescription>
    </CardHeader>
    <CardContent class="grid gap-4">
      <form @submit.prevent="handleRegister" class="grid gap-4">
        <div class="grid gap-2">
          <label for="username" class="text-sm font-medium leading-none">{{ t('auth.register.usernameLabel') }}</label>
          <Input id="username" v-model="form.username" type="text" :placeholder="t('auth.register.usernamePlaceholder')" required />
        </div>
        <div class="grid gap-2">
          <label for="email" class="text-sm font-medium leading-none">{{ t('auth.register.emailLabel') }}</label>
          <Input id="email" v-model="form.email" type="email" :placeholder="t('auth.register.emailPlaceholder')" required />
        </div>
        <div class="grid gap-2">
          <label for="password" class="text-sm font-medium leading-none">{{ t('auth.register.passwordLabel') }}</label>
          <Input id="password" v-model="form.password" type="password" required />
        </div>
        <Button type="submit" class="w-full py-6 mt-4 font-bold text-lg">
          {{ t('auth.register.submit') }}
        </Button>
      </form>
    </CardContent>
    <CardFooter class="flex flex-col gap-4 text-center mt-2">
      <div class="text-sm text-muted-foreground">
        {{ t('auth.register.haveAccount') }}
        <router-link to="/login" class="text-primary font-bold hover:underline underline-offset-4">
          {{ t('auth.register.signIn') }}
        </router-link>
      </div>
    </CardFooter>
  </Card>
</template>

<script setup lang="ts">
// Script setup de la vue: declare l'etat reactif, les computed et les actions utilisees par le template.
import { reactive } from 'vue';
import { useRouter } from 'vue-router';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { useLocale } from '@/composables/useLocale';

const router = useRouter();
const { t } = useLocale();
const form = reactive({
  username: '',
  email: '',
  password: '',
});

const handleRegister = () => {
  console.log('Registering...', form);
  router.push({ name: 'Login' });
};
</script>
