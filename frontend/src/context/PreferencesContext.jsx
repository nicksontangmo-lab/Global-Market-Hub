import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const PreferencesContext=createContext(null);
const textOriginals=new WeakMap();
const textLastValues=new WeakMap();
const attributeOriginals=new WeakMap();
const attributeLastValues=new WeakMap();
const translations=Object.freeze({"Marketplace":"Marché","Enquiries":"Demandes","My account":"Mon compte","Seller space":"Espace vendeur","Administration":"Administration","Become a seller":"Devenir vendeur","Cart":"Panier","Sign in":"Connexion","Sign out":"Déconnexion","Overview":"Vue d’ensemble","Products":"Produits","Add product":"Ajouter un produit","Add a product":"Ajouter un produit","Sales":"Ventes","Commissions":"Commissions","Business profile":"Profil professionnel","Product enquiries":"Demandes sur les produits","Seller Centre":"Espace vendeur","My products":"Mes produits","Product listings":"Annonces de produits","Manage photos, stock, and details for your listings.":"Gérez les photos, le stock et les détails de vos annonces.","Add your first product":"Ajouter votre premier produit","No product listings yet":"Aucune annonce pour le moment","Edit":"Modifier","Delete":"Supprimer","Remove":"Supprimer","Save":"Enregistrer","Save profile":"Enregistrer le profil","Save business profile":"Enregistrer le profil professionnel","Save changes":"Enregistrer les modifications","Submit product for review":"Envoyer le produit pour examen","Take photo":"Prendre une photo","Upload file":"Importer un fichier","Add photo":"Ajouter une photo","Product photos":"Photos du produit","Product information":"Informations sur le produit","Price and inventory":"Prix et stock","Price":"Prix","Currency":"Devise","Inventory":"Stock","Category":"Catégorie","Description":"Description","Product name":"Nom du produit","Cover photo":"Photo de couverture","First photo is used as the listing cover. JPG, PNG, or WebP supported.":"La première photo devient la couverture. JPG, PNG ou WebP acceptés.","Contact details":"Coordonnées","Contact information":"Coordonnées","Contact name":"Nom du contact","Phone / WhatsApp":"Téléphone / WhatsApp","Phone":"Téléphone","Store details":"Détails de la boutique","Business name":"Nom de l’entreprise","About your business":"À propos de votre activité","Business location":"Lieu de l’activité","Your storefront":"Votre boutique","Keep your contact and shop details clear for buyers.":"Présentez clairement vos coordonnées et votre boutique aux acheteurs.","CONTROL CENTRE":"CENTRE DE CONTRÔLE","Add sub-admin":"Ajouter un sous-administrateur","Product overview":"Aperçu des produits","Review recent listings and their publishing status.":"Consultez les annonces récentes et leur statut de publication.","Manage products":"Gérer les produits","CATALOGUE":"CATALOGUE","Current sub-admins":"Sous-administrateurs actuels","Saved settings":"Paramètres enregistrés","Marketplace listings":"Annonces de la marketplace","Add a sub-administrator":"Ajouter un sous-administrateur","Update sub-administrator":"Modifier le sous-administrateur","Grant access to an existing registered account. They will sign in with their existing credentials.":"Accordez l’accès à un compte déjà inscrit. La personne utilisera ses identifiants actuels.","Account email":"Adresse e-mail du compte","Access permissions":"Autorisations d’accès","Select which parts of the admin interface this account can use.":"Choisissez les parties de l’administration auxquelles ce compte peut accéder.","Seller management":"Gestion des vendeurs","Approve sellers and review seller accounts.":"Approuver les vendeurs et gérer leurs comptes.","Product management":"Gestion des produits","Review listings and update product status.":"Examiner les annonces et modifier leur statut.","Buyer enquiries":"Demandes des acheteurs","View and manage buyer requests.":"Consulter et gérer les demandes des acheteurs.","Sales management":"Gestion des ventes","Review sales and record confirmed orders.":"Examiner les ventes et enregistrer les commandes confirmées.","Manage commission records and payments.":"Gérer les commissions et les paiements.","Reports":"Rapports","View marketplace performance summaries.":"Consulter les résultats de la marketplace.","Save sub-admin access":"Enregistrer les accès","Update access":"Mettre à jour les accès","Change permissions":"Modifier les autorisations","Revoke access":"Révoquer l’accès","Preview dashboard":"Prévisualiser le tableau de bord","Active":"Actif","No permissions assigned":"Aucune autorisation attribuée","Platform settings":"Paramètres de la plateforme","Manage named configuration values used by the marketplace.":"Gérez les paramètres de configuration de la marketplace.","Setting key":"Clé du paramètre","Value in JSON":"Valeur JSON","JSON preview":"Aperçu JSON","Save setting":"Enregistrer le paramètre","Edit setting":"Modifier le paramètre","Nothing here yet.":"Rien à afficher pour le moment.","Listing status":"Statut de l’annonce","Pending":"En attente","Draft":"Brouillon","Hidden":"Masqué","Removed":"Retiré","Choose language":"Choisir la langue","Choose color theme":"Choisir le thème de couleur","English":"Anglais","French":"Français","Forest":"Forêt","Ocean":"Océan","Terracotta":"Terracotta","No product listings are available yet.":"Aucune annonce de produit pour le moment.","Browse products":"Parcourir les produits","Search products":"Rechercher des produits","Search products by name or description":"Rechercher par nom ou description","View \u0026 enquire":"Voir et demander","View product":"Voir le produit","Add to cart":"Ajouter au panier","Out of stock":"Rupture de stock","Price (XAF)":"Prix (XAF)","All":"Tout","Loading products…":"Chargement des produits…","Page not found":"Page introuvable","Reload page":"Recharger la page","The page could not load":"La page n’a pas pu charger","Product not found":"Produit introuvable","Buyer support":"Assistance acheteur","Send an enquiry":"Envoyer une demande","Your name":"Votre nom","Quantity":"Quantité","Message":"Message","Submit":"Envoyer","Send enquiry":"Envoyer la demande","Create an account":"Créer un compte","Welcome back":"Bon retour","Email":"E-mail","Password":"Mot de passe","Repeat password":"Répéter le mot de passe","Full name":"Nom complet","Accept the privacy policy":"Accepter la politique de confidentialité","Create seller account":"Créer un compte vendeur","Create buyer account":"Créer un compte acheteur","Your business at a glance":"Votre activité en un coup d’œil","Manage your products, follow up on enquiries, and keep your profile up to date.":"Gérez vos produits, suivez les demandes et gardez votre profil à jour.","Confirmed sales":"Ventes confirmées","Sales value":"Montant des ventes","Commission obligations":"Commissions dues","Commission status":"État des commissions","View history":"Voir l’historique","Business information":"Informations sur l’activité","Changes update your seller profile.":"Ces modifications mettent à jour votre profil vendeur.","Keep your public seller information accurate and easy to understand.":"Présentez des informations vendeur exactes et faciles à comprendre.","Commission management":"Gestion des commissions","Commission agreements":"Accords de commission","Sub-administrator access":"Accès des sous-administrateurs","Activity log":"Journal d’activité","Record sale":"Enregistrer une vente","Record confirmed sale":"Enregistrer une vente confirmée","Sales history":"Historique des ventes","Approve":"Approuver","Reject":"Refuser","Suspend":"Suspendre","Reactivate":"Réactiver","No seller accounts found.":"Aucun compte vendeur trouvé.","No enquiries found.":"Aucune demande trouvée.","No sales recorded.":"Aucune vente enregistrée.","No commission obligations yet.":"Aucune commission due pour le moment.","Choose category":"Choisir une catégorie","Search":"Rechercher","View details":"Voir les détails","Continue shopping":"Continuer les achats","Proceed to checkout":"Passer à la commande","Your cart is empty":"Votre panier est vide","Product details":"Détails du produit","Availability":"Disponibilité","Business address":"Adresse professionnelle","City, region, or pickup location":"Ville, région ou lieu de retrait","A short introduction to your business":"Une courte présentation de votre activité","Describe the product, materials, or features buyers should know.":"Décrivez le produit, ses matériaux et ses caractéristiques.","No confirmed sales yet.":"Aucune vente confirmée pour le moment.","Commissions \u0026 payment history":"Commissions et historique des paiements","No enquiries for your products yet.":"Aucune demande sur vos produits pour le moment.","Add clear details so buyers know what you offer.":"Ajoutez des informations claires pour présenter votre offre.","Name, category, and a useful description.":"Nom, catégorie et description utile.","Set the price and available stock.":"Définissez le prix et le stock disponible.","Add up to 10 clear photos. Large images are automatically compressed.":"Ajoutez jusqu’à 10 photos nettes. Les grandes images sont compressées automatiquement.","You can edit these details later.":"Vous pourrez modifier ces informations plus tard.","Add your first product to start building your catalogue.":"Ajoutez un premier produit pour commencer votre catalogue.","Delete this product?":"Supprimer ce produit ?","Keep product":"Garder le produit","Yes, delete product":"Oui, supprimer le produit","Take a photo":"Prendre une photo","This action cannot be undone.":"Cette action est irréversible.","Find your next opportunity":"Trouvez votre prochaine opportunité","A BETTER WAY TO TRADE":"UNE MEILLEURE FAÇON DE COMMERÇER","THE MARKETPLACE":"LA MARKETPLACE","Discover goods.":"Découvrez des produits.","One hub for buyers and sellers.":"Un espace pour acheteurs et vendeurs.","Previous":"Précédent","Next":"Suivant","Page":"Page","No products found.":"Aucun produit trouvé.","Items requested":"Articles demandés","Your cart":"Votre panier","Contact the team":"Contacter l’équipe","Privacy \u0026 confidentiality":"Confidentialité et vie privée","Find products. Build partnerships.":"Trouvez des produits. Créez des partenariats.","Explore the marketplace":"Explorer la marketplace","Buyer account":"Compte acheteur","For sellers":"Pour les vendeurs","Seller sign in":"Connexion vendeur","Help \u0026 policies":"Aide et politiques","Privacy \u0026 Confidentiality Policy":"Politique de confidentialité","I have read and accept the":"J’ai lu et j’accepte la","I agree to the":"J’accepte la","Your business name":"Nom de votre entreprise","Hide password":"Masquer le mot de passe","Show password":"Afficher le mot de passe"});

const extendedTranslations=Object.freeze({...translations,...{"Build connections.":"Créez des liens.","Explore products from independent sellers, compare your options, and send an order request when you find the right fit.":"Découvrez les produits de vendeurs indépendants, comparez les offres et envoyez une demande lorsque vous trouvez le bon produit.","Explore marketplace":"Explorer la marketplace","Trusted enquiries. Human support. Local expertise.":"Des demandes fiables. Une assistance humaine. Une expertise locale.","Global reach,":"Une portée mondiale,","local relationships":"des liens locaux","Search products...":"Rechercher des produits…","Search by category":"Rechercher par catégorie","No products match your search. Try another keyword or category.":"Aucun produit ne correspond à votre recherche. Essayez un autre mot-clé ou une autre catégorie.","listings":"annonces","We received your order request":"Nous avons reçu votre demande de commande","This is a request for seller confirmation, not a completed or paid order. Stock is not reserved. Our team will contact you about availability and payment.":"Il s’agit d’une demande de confirmation au vendeur, pas d’une commande payée. Le stock n’est pas réservé. Notre équipe vous contactera au sujet de la disponibilité et du paiement.","Reference:":"Référence :","Items requested":"Articles demandés","each":"l’unité","Totals are estimates. Sellers must confirm availability, final pricing, and delivery before a sale is recorded.":"Les totaux sont estimatifs. Le vendeur doit confirmer la disponibilité, le prix final et la livraison avant l’enregistrement d’une vente.","Delivery location or other requirements":"Lieu de livraison ou autres précisions","Submitting creates enquiries for the products in your cart. It does not charge you or reserve stock.":"L’envoi crée des demandes pour les produits de votre panier. Aucun paiement ni réservation de stock n’est effectué.","Submitting request...":"Envoi de la demande…","Submit order request":"Envoyer la demande de commande","A clearer way for buyers and independent sellers to connect.":"Une façon simple de mettre en relation acheteurs et vendeurs indépendants.","Discover goods, compare options, and send a request directly through the marketplace.":"Découvrez des produits, comparez les offres et envoyez directement une demande sur la marketplace.","Order requests are confirmed with sellers before a sale is completed.":"Les demandes sont confirmées avec les vendeurs avant la finalisation d’une vente.","Contact details":"Coordonnées","Name":"Nom","Note for the sellers":"Note pour les vendeurs","No products found.":"Aucun produit trouvé.","Your account has no assigned administration permissions. Contact the main administrator.":"Aucune autorisation administrative ne vous a été attribuée. Contactez l’administrateur principal.","Nothing here yet.":"Rien à afficher pour le moment.","No product listings are available yet.":"Aucune annonce de produit disponible pour le moment.","Promote an existing registered account":"Attribuer un rôle à un compte déjà inscrit","Sub-admin dashboard preview":"Aperçu du tableau de bord du sous-administrateur","Return to main admin":"Retour à l’administration principale","Privacy \u0026 Confidentiality Policy":"Politique de confidentialité et de protection des données","Information we collect":"Informations collectées","Account details such as your name, email address, and sign-in information.":"Les informations du compte, comme votre nom, votre adresse e-mail et vos identifiants de connexion.","Seller details such as phone number, business information, product listings, and images.":"Les informations du vendeur, comme le numéro de téléphone, les renseignements professionnels, les annonces et les images.","Information you submit in product enquiries and order requests, including your name, phone number, requested items, and message.":"Les informations fournies dans les demandes de renseignements et de commande, notamment votre nom, votre téléphone, les articles demandés et votre message.","Basic account activity needed to operate and protect the marketplace.":"Les activités essentielles du compte nécessaires au fonctionnement et à la protection de la marketplace.","How we use and share it":"Utilisation et partage des informations","To create and secure accounts and provide marketplace features.":"Pour créer et sécuriser les comptes et fournir les fonctionnalités de la marketplace.","To pass a product enquiry or order request to the marketplace staff and seller handling it so they can respond.":"Pour transmettre les demandes de produit ou de commande à l’équipe et au vendeur concernés afin qu’ils puissent répondre.","To process authentication and marketplace data using services configured by the site operator, including Supabase.":"Pour traiter l’authentification et les données de la marketplace au moyen des services configurés par l’exploitant du site, notamment Supabase.","Your choices":"Vos choix","You can choose not to create an account.":"Vous pouvez choisir de ne pas créer de compte.","You can update profile details available in your account.":"Vous pouvez modifier les informations de profil disponibles dans votre compte.","For questions or information requests, contact the marketplace operator through the contact channel provided for this service.":"Pour toute question ou demande d’information, contactez l’exploitant de la marketplace par le canal indiqué pour ce service.","This policy covers information submitted through Global Market Hub. The site operator should provide current contact details and any additional notices required where the service operates.":"Cette politique concerne les informations transmises via Global Market Hub. L’exploitant du site doit fournir ses coordonnées à jour ainsi que les avis supplémentaires requis dans les régions où le service est proposé.","Return to account creation":"Retour à la création de compte","Account":"Compte","Open enquiries":"Demandes ouvertes","Recent enquiries":"Demandes récentes","Purchase history":"Historique des achats","General enquiry":"Demande générale","You have not sent any enquiries yet.":"Vous n’avez pas encore envoyé de demande.","No purchases have been confirmed yet.":"Aucun achat n’a encore été confirmé.","item(s)":"article(s)","Phone / WhatsApp":"Téléphone / WhatsApp","Quantity":"Quantité","Seller centre":"Espace vendeur","Platform settings":"Paramètres de la plateforme","Sub-administrator management":"Gestion des sous-administrateurs","Category management":"Gestion des catégories","Reports":"Rapports","Agreements":"Accords","Settings":"Paramètres","Activity":"Activité","Sub-admins":"Sous-administrateurs","Product overview":"Aperçu des produits","Latest product activity":"Activité récente des produits","Manage categories":"Gérer les catégories","Create category":"Créer une catégorie","Update setting":"Modifier le paramètre","Add category":"Ajouter une catégorie","Seller approval status:":"Statut d’approbation du vendeur :"}});

const uiTranslations=Object.freeze({
  "Light": "Clair",
  "Dark": "Sombre",
  "Choose light or dark mode": "Choisir le mode clair ou sombre",
  "Main administrator interface": "Interface de l’administrateur principal",
  "Sub-administrator interface": "Interface du sous-administrateur",
  "Main admin": "Administrateur principal",
  "Sub-admin": "Sous-administrateur",
  "Revoke sub-admin access?": "Révoquer l’accès du sous-administrateur ?",
  "will lose access to the admin dashboard and its tools. Their account and marketplace history will remain.": "perdra l’accès au tableau de bord et à ses outils. Son compte et son historique sur la marketplace seront conservés.",
  "Cancel": "Annuler",
  "Revoke access": "Révoquer l’accès",
  "Revoking…": "Révocation…",
  "Open sub-admin dashboard": "Ouvrir le tableau de bord du sous-administrateur",
  "Sub-administrator access was revoked. This account can no longer open admin tools.": "L’accès du sous-administrateur a été révoqué. Ce compte ne peut plus accéder aux outils d’administration.",
  "Supabase returned an unexpected response. Refresh this page and check the table query and row level security policies.": "Supabase a renvoyé une réponse inattendue. Actualisez cette page et vérifiez la requête de table et les règles de sécurité au niveau des lignes.",
  "SUPPORT CONTACT": "CONTACT ASSISTANCE",
  "Global Market Hub on WhatsApp": "Global Market Hub sur WhatsApp",
  "WhatsApp:": "WhatsApp :",
  "Contact support": "Contacter l’assistance",
  "Frequently asked questions": "Questions fréquentes",
  "A quick introduction ·": "Une présentation rapide ·",
  "Account creation is disabled until Supabase is configured. Open any workspace to edit its layout; preview changes are not saved.": "La création de compte est désactivée tant que Supabase n’est pas configuré. Ouvrez un espace pour modifier son interface ; les modifications d’aperçu ne sont pas enregistrées.",
  "Sign-in and account creation require Supabase. Configure VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in frontend/.env to enable them.": "La connexion et la création de compte nécessitent Supabase. Configurez VITE_SUPABASE_URL et VITE_SUPABASE_ANON_KEY dans frontend/.env pour les activer.",
  "Open local interface preview": "Ouvrir l’aperçu local d’une interface",
  "Hide interface previews": "Masquer les aperçus d’interfaces",
  "All statuses": "Tous les statuts",
  "BUYER ACCOUNT": "COMPTE ACHETEUR",
  "BUYER SUPPORT": "ASSISTANCE ACHETEUR",
  "Back": "Retour",
  "Back to dashboard": "Retour au tableau de bord",
  "Back to marketplace": "Retour à la marketplace",
  "Back to products": "Retour aux produits",
  "Browse marketplace": "Parcourir la marketplace",
  "CUSTOMER SERVICE": "SERVICE CLIENT",
  "Change the status filter or search words.": "Modifiez le filtre de statut ou les termes recherchés.",
  "Choose active product": "Choisir un produit actif",
  "Choose an interface to preview": "Choisir une interface à prévisualiser",
  "Choose seller": "Choisir un vendeur",
  "Choose the name and phone number buyers can use to reach you.": "Choisissez le nom et le numéro auxquels les acheteurs peuvent vous joindre.",
  "Commission balance": "Solde des commissions",
  "Commissions & payment history": "Commissions et historique des paiements",
  "Confirm payment": "Confirmer le paiement",
  "Create agreement": "Créer un accord",
  "Email address": "Adresse e-mail",
  "Enquire about this product": "Demander des informations sur ce produit",
  "Enquiry queue": "File des demandes",
  "Enter a valid JSON value. Text values need quotation marks.": "Saisissez une valeur JSON valide. Les textes doivent être entre guillemets.",
  "Estimated total": "Total estimé",
  "Exit preview": "Quitter l’aperçu",
  "FINANCIALS": "FINANCES",
  "Fixed": "Fixe",
  "GLOBAL": "GLOBAL",
  "GLOBAL MARKET HUB": "GLOBAL MARKET HUB",
  "Global Market Hub. All rights reserved.": "Global Market Hub. Tous droits réservés.",
  "Help & policies": "Aide et politiques",
  "Hide seller": "Masquer le vendeur",
  "LOCAL DEVELOPMENT": "DÉVELOPPEMENT LOCAL",
  "Local frontend preview ·": "Aperçu local de l’interface ·",
  "MARKET HUB": "MARKET HUB",
  "MARKETPLACE": "MARKETPLACE",
  "MARKETPLACE OPERATIONS": "GESTION DE LA MARKETPLACE",
  "My dashboard": "Mon tableau de bord",
  "Net:": "Net :",
  "No commissions recorded.": "Aucune commission enregistrée.",
  "No enquiries match this view": "Aucune demande ne correspond à cette vue",
  "No image available": "Aucune image disponible",
  "No sellers match these filters": "Aucun vendeur ne correspond à ces filtres",
  "Open a workspace without signing in. Sample data is shown and changes are not saved.": "Ouvrez un espace sans vous connecter. Des données exemples sont affichées et les modifications ne sont pas enregistrées.",
  "Paid": "Payé",
  "Payment confirmed": "Paiement confirmé",
  "Percentage": "Pourcentage",
  "Preview an interface": "Prévisualiser une interface",
  "Prices, inventory, commission and the 48-hour payment deadline are verified and calculated by the server.": "Les prix, stocks, commissions et délais de paiement de 48 heures sont vérifiés et calculés par le serveur.",
  "Privacy & Confidentiality Policy": "Politique de confidentialité et de protection des données",
  "Privacy & confidentiality": "Confidentialité et vie privée",
  "Product:": "Produit :",
  "REQUEST SUBMITTED": "DEMANDE ENVOYÉE",
  "Rejected": "Refusé",
  "Remove seller access?": "Supprimer l’accès vendeur ?",
  "Return to marketplace": "Retour à la marketplace",
  "Review messages, follow up with buyers, and record confirmed sales.": "Consultez les messages, répondez aux acheteurs et enregistrez les ventes confirmées.",
  "Review seller accounts, hide sellers from the marketplace, or remove seller access.": "Examinez les comptes vendeurs, masquez-les de la marketplace ou supprimez leur accès vendeur.",
  "SELLER CENTRE": "ESPACE VENDEUR",
  "Share a general location. You do not need to enter a private home address.": "Indiquez une localisation générale. Il n’est pas nécessaire de saisir une adresse personnelle.",
  "Sign in to track your enquiries and purchase requests.": "Connectez-vous pour suivre vos demandes et requêtes d’achat.",
  "Skip": "Ignorer",
  "Suspended": "Suspendu",
  "These details help buyers recognize your shop and understand what you offer.": "Ces informations aident les acheteurs à reconnaître votre boutique et à comprendre votre offre.",
  "Totals are grouped by currency and are estimates. Sellers must confirm availability, final pricing, and delivery before a sale is recorded.": "Les totaux sont regroupés par devise et restent estimatifs. Les vendeurs doivent confirmer la disponibilité, le prix final et la livraison avant la vente.",
  "Try another name or status.": "Essayez un autre nom ou statut.",
  "Update status": "Modifier le statut",
  "Use a short key with letters, numbers, dots, dashes, or underscores.": "Utilisez une clé courte avec des lettres, chiffres, points, tirets ou traits de soulignement.",
  "Version 2026-12-17": "Version 2026-12-17",
  "View & enquire": "Voir et demander",
  "YOUR STOREFRONT": "VOTRE BOUTIQUE",
  "You can update these details whenever they change.": "Vous pouvez modifier ces informations dès qu’elles changent.",
  "You do not need an account to contact our team.": "Vous n’avez pas besoin de compte pour contacter notre équipe.",
  "Your account profile could not be loaded. Contact support.": "Impossible de charger votre profil. Contactez l’assistance.",
  "item": "article",
  "item(s) -": "article(s) -",
  "matching": "correspondant(s)",
  "matching requests": "demandes correspondantes",
  "of": "sur",
  "permission": "autorisation",
  "record": "enregistrement",
  "seller": "vendeur",
  "will be removed from your product listings and marketplace. It will also be removed from buyers’ carts the next time they open them. This action cannot be undone.": "sera retiré de vos annonces et de la marketplace, ainsi que des paniers des acheteurs à leur prochaine ouverture. Cette action est irréversible.",
  "will no longer have a seller account and their listings will be removed from the marketplace. Existing sales records are retained for history.": "n’aura plus de compte vendeur et ses annonces seront retirées de la marketplace. L’historique des ventes sera conservé.",
  "· Deadline:": "· Échéance :",
  "· Due": "· À payer le",
  "· Joined": "· Inscription le",
  "· Qty": "· Qté",
  "· Quantity:": "· Quantité :",
  "· Ref:": "· Réf. :",
  "· Stock": "· Stock",
  "· sample data, not saved": "· données exemples, non enregistrées",
  "Administration sections": "Sections d’administration",
  "At least 8 characters": "Au moins 8 caractères",
  "Buyer email": "E-mail de l’acheteur",
  "Buyer name": "Nom de l’acheteur",
  "Category name": "Nom de la catégorie",
  "Filter enquiries": "Filtrer les demandes",
  "Filter sellers by status": "Filtrer les vendeurs par statut",
  "For example, Mboa Home Goods": "Par exemple, Mboa Home Goods",
  "Global Market Hub home": "Accueil de Global Market Hub",
  "Help and policies": "Aide et politiques",
  "Marketplace links": "Liens de la marketplace",
  "Notes": "Notes",
  "Notifications": "Notifications",
  "Payment method": "Mode de paiement",
  "Phone number": "Numéro de téléphone",
  "Product reference and message": "Référence du produit et message",
  "Receipt/reference": "Reçu/référence",
  "Repeat your password": "Répétez votre mot de passe",
  "Search buyer or product": "Rechercher un acheteur ou un produit",
  "Search enquiries": "Rechercher des demandes",
  "Search name, business, email": "Rechercher un nom, une entreprise ou un e-mail",
  "Search sellers": "Rechercher des vendeurs",
  "Seller links": "Liens vendeurs",
  "Seller profile UUID": "UUID du profil vendeur",
  "Seller workspace": "Espace vendeur",
  "Town or city, region": "Ville ou région",
  "What do you sell? What makes your business special?": "Que vendez-vous ? Qu’est-ce qui rend votre activité particulière ?",
  "Your full name": "Votre nom complet",
  "e.g. Handwoven market basket": "ex. : panier tressé à la main",
  "name@example.com": "nom@exemple.com",
  "site_name": "nom_du_site",
  "slug": "identifiant URL",
  "{\"name\":\"Global Market Hub\"}": "{\"name\":\"Global Market Hub\"}",
  "+ Add a product": "+ Ajouter un produit",
  ". Check that Supabase is configured.": ". Vérifiez la configuration de Supabase.",
  ". Product submissions will remain unpublished until approval.": ". Les produits soumis resteront masqués jusqu’à leur approbation.",
  "/1000 characters": "/1000 caractères",
  "Quantity:": "Quantité :",
  "Save agreement": "Enregistrer l’accord",
  "Save payment": "Enregistrer le paiement",
  "Saving replaces the value stored under this key.": "L’enregistrement remplace la valeur associée à cette clé.",
  "Seller": "Vendeur",
  "Seller accounts": "Comptes vendeurs",
  "selected": "sélectionné(s)",
  "Forgot password?": "Mot de passe oublié ?",
  "Install app": "Installer l’application",
  "Loading page...": "Chargement de la page...",
  "Add to your home screen": "Ajouter à l’écran d’accueil",
  "iPhone/iPad: in Safari, tap Share, then “Add to Home Screen.” Android: open the browser menu and choose “Install” or “Add to Home screen.”": "iPhone/iPad : dans Safari, touchez Partager puis « Sur l’écran d’accueil ». Android : ouvrez le menu du navigateur et choisissez « Installer » ou « Ajouter à l’écran d’accueil »."
});

// Shared labels and empty states used across buyer, seller, and admin screens.
const completeFrenchTranslations=Object.freeze({
  "Administration":"Administration","Account":"Compte","Active":"Actif","Add category":"Ajouter une catégorie","Add photo":"Ajouter une photo","Add product":"Ajouter un produit","Add sub-admin":"Ajouter un sous-administrateur","All":"Tout","Become a seller":"Devenir vendeur","Browse products":"Parcourir les produits","Business location":"Lieu de l’activité","Business name":"Nom de l’entreprise","Business profile":"Profil professionnel","Buyer enquiries":"Demandes des acheteurs","Cart":"Panier","Category":"Catégorie","Change permissions":"Modifier les autorisations","Commissions":"Commissions","Contact details":"Coordonnées","Contact name":"Nom du contact","Continue shopping":"Continuer les achats","Create category":"Créer une catégorie","Currency":"Devise","Delete":"Supprimer","Delete this product?":"Supprimer ce produit ?","Description":"Description","Draft":"Brouillon","Edit":"Modifier","Edit setting":"Modifier le paramètre","Enquiries":"Demandes","Full name":"Nom complet","Hidden":"Masqué","Inventory":"Stock","Items requested":"Articles demandés","Keep product":"Garder le produit","Listing status":"Statut de l’annonce","Manage products":"Gérer les produits","Message":"Message","My products":"Mes produits","Name":"Nom","Next":"Suivant","No confirmed sales yet.":"Aucune vente confirmée pour le moment.","No product listings are available yet.":"Aucune annonce de produit disponible pour le moment.","No product listings yet":"Aucune annonce pour le moment","No sales recorded.":"Aucune vente enregistrée.","Nothing here yet.":"Rien à afficher pour le moment.","Open enquiries":"Demandes ouvertes","Order inbox":"Boîte de réception des commandes","Page not found":"Page introuvable","Password":"Mot de passe","Pending":"En attente","Phone / WhatsApp":"Téléphone / WhatsApp","Platform settings":"Paramètres de la plateforme","Position":"Position","Previous":"Précédent","Price":"Prix","Product information":"Informations sur le produit","Product listings":"Annonces de produits","Product name":"Nom du produit","Product overview":"Aperçu des produits","Product photos":"Photos du produit","Products":"Produits","Purchase history":"Historique des achats","Quantity":"Quantité","Recent enquiries":"Demandes récentes","Record confirmed sale":"Enregistrer une vente confirmée","Record sale":"Enregistrer une vente","Remove":"Supprimer","Remove from cart":"Retirer du panier","Sales":"Ventes","Sales history":"Historique des ventes","Sales management":"Gestion des ventes","Search by category":"Rechercher par catégorie","Search products":"Rechercher des produits","Search products...":"Rechercher des produits…","Seller management":"Gestion des vendeurs","Send an enquiry":"Envoyer une demande","Send enquiry":"Envoyer une demande","Setting key":"Clé du paramètre","Sign in":"Se connecter","Sign out":"Se déconnecter","Store details":"Informations sur la boutique","Take photo":"Prendre une photo","The page could not load":"La page n’a pas pu se charger","Upload file":"Importer un fichier","View history":"Voir l’historique","Your cart":"Votre panier","Your cart is empty":"Votre panier est vide","Your name":"Votre nom","each":"l’unité","item(s)":"article(s)","listings":"annonces",
  "About your business":"À propos de votre activité","Access permissions":"Autorisations d’accès","Account email":"Adresse e-mail du compte","Add clear details so buyers know what you offer.":"Ajoutez des détails clairs pour présenter votre offre.","Add your first product":"Ajouter votre premier produit","Add your first product to start building your catalogue.":"Ajoutez un premier produit pour commencer votre catalogue.","Add up to 10 clear photos. Large images are automatically compressed.":"Ajoutez jusqu’à 10 photos nettes. Les grandes images sont compressées automatiquement.","Buyer phone and email are private. Contact the admin team to coordinate with the buyer.":"Le téléphone et l’adresse e-mail de l’acheteur sont privés. Contactez l’équipe d’administration pour coordonner avec lui.","Browse independent sellers and send a request when you find what you need.":"Parcourez les vendeurs indépendants et envoyez une demande lorsque vous trouvez ce qu’il vous faut.","Business at a glance":"Vue d’ensemble de votre activité","Catalogue":"Catalogue","Commission obligations":"Commissions dues","Commission status":"Statut de la commission","Confirmed sales":"Ventes confirmées","Delivery location or other requirements":"Lieu de livraison ou autres précisions","Describe the product, materials, or features buyers should know.":"Décrivez le produit, ses matériaux et ses caractéristiques.","Display position (0 appears first)":"Position d’affichage (0 apparaît en premier)","First photo is used as the listing cover. JPG, PNG, or WebP supported.":"La première photo sert de couverture. Formats JPG, PNG ou WebP acceptés.","Grant access to an existing registered account. They will sign in with their existing credentials.":"Accordez l’accès à un compte déjà inscrit. La personne utilisera ses identifiants actuels.","I have read and accept the":"J’ai lu et j’accepte la","Keep your contact and shop details clear for buyers.":"Présentez clairement vos coordonnées et votre boutique aux acheteurs.","Manage named configuration values used by the marketplace.":"Gérez les paramètres nommés utilisés par la marketplace.","Manage photos, stock, and details for your listings.":"Gérez les photos, le stock et les détails de vos annonces.","Manage your products, follow up on enquiries, and keep your profile up to date.":"Gérez vos produits, suivez les demandes et tenez votre profil à jour.","Name, category, and a useful description.":"Nom, catégorie et description utile.","Next product photo":"Photo suivante du produit","No order requests for your products yet.":"Aucune demande de commande pour vos produits.","No permissions assigned":"Aucune autorisation attribuée","No product image available":"Aucune image de produit disponible","No products match your search. Try another keyword or category.":"Aucun produit ne correspond à votre recherche. Essayez un autre mot-clé ou une autre catégorie.","No recent order requests.":"Aucune demande de commande récente.","Note for the sellers":"Note pour les vendeurs","Open order inbox":"Ouvrir la boîte de réception des commandes","Page":"Page","Previous product photo":"Photo précédente du produit","Product ID:":"ID du produit :","Reference:":"Référence :","Repeat password":"Répéter le mot de passe","Requests for your products only. Buyer contact details are handled by the admin team.":"Demandes concernant uniquement vos produits. L’équipe d’administration gère les coordonnées des acheteurs.","Review recent listings and their publishing status.":"Consultez les annonces récentes et leur statut de publication.","Seller approval status:":"Statut d’approbation du vendeur :","Select which parts of the admin interface this account can use.":"Choisissez les parties de l’administration accessibles à ce compte.","Set the price and available stock.":"Définissez le prix et le stock disponible.","Submitting creates enquiries for the products in your cart. It does not charge you or reserve stock.":"L’envoi crée des demandes pour les produits de votre panier. Aucun paiement ni réservation de stock n’est effectué.","This is a request for seller confirmation, not a completed or paid order. Stock is not reserved. Our team will contact you about availability and payment.":"Il s’agit d’une demande de confirmation au vendeur, pas d’une commande payée. Le stock n’est pas réservé. Notre équipe vous contactera au sujet de la disponibilité et du paiement.","Value in JSON":"Valeur au format JSON","We received your order request":"Nous avons reçu votre demande de commande","You can edit these details later.":"Vous pourrez modifier ces informations plus tard.","You have not sent any enquiries yet.":"Vous n’avez encore envoyé aucune demande.","Your account has no assigned administration permissions. Contact the main administrator.":"Aucune autorisation administrative ne vous a été attribuée. Contactez l’administrateur principal.","Your business at a glance":"Vue d’ensemble de votre activité","Find products. Connect directly.":"Trouvez des produits. Échangez directement.","Global Market Hub.":"Global Market Hub.","Find products. Build partnerships.":"Trouvez des produits. Créez des partenariats.","No purchases have been confirmed yet.":"Aucun achat n’a encore été confirmé.","No commission obligations yet.":"Aucune commission due pour le moment."
  ,"WhatsApp contact number":"Numéro WhatsApp","What does your business sell?":"Que vend votre entreprise ?","Your shop or business name":"Nom de votre boutique ou entreprise","Briefly describe your products or services":"Décrivez brièvement vos produits ou services","Passwords do not match.":"Les mots de passe ne correspondent pas.","Please complete every required field.":"Veuillez remplir tous les champs obligatoires.","Please wait...":"Veuillez patienter…","Create seller account":"Créer un compte vendeur","Sign in securely":"Se connecter en toute sécurité","Set up your business profile to join the marketplace.":"Créez le profil de votre entreprise pour rejoindre la marketplace.","Hide password":"Masquer le mot de passe","Show password":"Afficher le mot de passe","Hide repeated password":"Masquer le mot de passe répété","Show repeated password":"Afficher le mot de passe répété","Already registered? ":"Déjà inscrit(e) ? ","Need a seller account? ":"Besoin d’un compte vendeur ? ","Register":"S’inscrire","Enter phone number":"Saisissez le numéro de téléphone","Choose country calling code":"Choisir l’indicatif du pays","Phone number":"Numéro de téléphone","ACCOUNT SECURITY":"SÉCURITÉ DU COMPTE","Add a category":"Ajouter une catégorie","BUYER REQUESTS":"DEMANDES DES ACHETEURS","CATEGORY ORDER":"ORDRE DES CATÉGORIES","Create and organize the product categories buyers and sellers see across the marketplace.":"Créez et organisez les catégories visibles sur la marketplace.","Create your first category to organize marketplace listings.":"Créez votre première catégorie pour organiser les annonces.","Delete this category?":"Supprimer cette catégorie ?","Display position":"Position d’affichage","Give the category a clear name, URL slug, and place in the list.":"Donnez un nom clair à la catégorie, un identifiant URL et une position.","Marketplace categories":"Catégories de la marketplace","No categories yet":"Aucune catégorie pour le moment","Review applications":"Examiner les demandes","Review seller applications and business profiles, then approve or reject access.":"Examinez les demandes et profils vendeurs, puis approuvez ou refusez l’accès.","Review the applicant’s contact and business profile, then approve or reject seller access.":"Examinez les coordonnées et le profil de l’entreprise, puis approuvez ou refusez l’accès.","SELLER APPLICATIONS":"DEMANDES DE VENDEURS","URL slug":"Identifiant URL","Use lowercase letters, numbers, and single hyphens.":"Utilisez des minuscules, des chiffres et des tirets simples.","WhatsApp":"WhatsApp","waiting for review":"en attente d’examen","Sign out of your account?":"Se déconnecter de votre compte ?","You will be signed out of this account on this device. You can sign in again at any time.":"Vous serez déconnecté(e) de ce compte sur cet appareil. Vous pourrez vous reconnecter à tout moment.","The category will be removed if no existing products use it and at least one active category remains. Product records are kept intact.":"La catégorie sera supprimée si aucun produit ne l’utilise et qu’il reste une catégorie active. Les produits sont conservés.","This category will be removed from your product listings and marketplace. It will also be removed from buyers’ carts the next time they open them. This action cannot be undone.":"Cette catégorie sera retirée des annonces et de la marketplace, ainsi que des paniers des acheteurs. Cette action est irréversible."
});

const remainingFrenchTranslations=Object.freeze({
  "MARKETPLACE STATUS":"ÉTAT DE LA MARKETPLACE",
  "Marketplace is active":"La marketplace est active",
  "Marketplace is paused":"La marketplace est en pause",
  "Save the current availability state in platform settings. You can change it at any time.":"Enregistrez l’état de disponibilité dans les paramètres. Vous pourrez le modifier à tout moment.",
  "Marketplace activated.":"Marketplace activée.",
  "Marketplace paused.":"Marketplace mise en pause.",
  "Marketplace temporarily unavailable":"Marketplace temporairement indisponible",
  "We’re preparing the marketplace. Please check back soon.":"La marketplace est en préparation. Revenez bientôt.",
  "Administrator sign in":"Connexion administrateur",
  "Sign out?":"Se déconnecter ?",
  "Are you sure you want to sign out of your account?":"Voulez-vous vraiment vous déconnecter de votre compte ?",
  "Cancel":"Annuler",
  "Optional display name":"Nom d’affichage facultatif",
  "e.g. Regional sales lead":"ex. : Responsable régional des ventes",
  "Only administrators see this label. Leave blank to use the account name.":"Seuls les administrateurs voient ce nom. Laissez vide pour utiliser le nom du compte.",
  "Category management":"Gestion des catégories",
  "Create and organize the product categories buyers and sellers see across the marketplace.":"Créez et organisez les catégories de produits visibles par les acheteurs et les vendeurs.",
  "Add a category":"Ajouter une catégorie",
  "Give the category a clear name, URL slug, and place in the list.":"Choisissez un nom clair, un identifiant d’URL et une position dans la liste.",
  "Category name":"Nom de la catégorie",
  "URL slug":"Identifiant d’URL",
  "Display position":"Position d’affichage",
  "Add category":"Ajouter la catégorie",
  "Marketplace categories":"Catégories de la marketplace",
  "View marketplace":"Voir la marketplace",
  "Preview":"Aperçu",
  "Visible in marketplace":"Visible sur la marketplace",
  "Hidden from marketplace":"Masquée sur la marketplace",
  "Product count unavailable":"Nombre de produits indisponible",
  "Delete category?":"Supprimer la catégorie ?",
  "Edit category":"Modifier la catégorie",
  "Category order":"Ordre des catégories",
  "Sales management":"Gestion des ventes",
  "Record confirmed sale":"Enregistrer une vente confirmée",
  "Sales history":"Historique des ventes",
  "0 appears first. Use a higher number to show it later.":"0 apparaît en premier. Choisissez un nombre plus élevé pour l’afficher plus tard.",
  "Business:":"Entreprise :","Joined":"Inscrit le","Location:":"Localisation :","Lowercase letters and numbers separated by hyphens.":"Minuscules et chiffres séparés par des tirets.","MARKETPLACE SETUP":"CONFIGURATION DE LA MARKETPLACE","No WhatsApp number":"Aucun numéro WhatsApp","Recent order details":"Détails des commandes récentes","Enter an international number with country code, such as +237612345678.":"Saisissez un numéro international avec indicatif du pays, par exemple +237612345678.","categories · lower positions appear first.":"catégories · les positions inférieures apparaissent en premier.","e.g. Home & Living":"ex. : Maison et décoration","home-living":"maison-decoration","This category will be removed from your product listings and marketplace. It will also be removed from buyers’ carts the next time they open them. This action cannot be undone.":"Cette catégorie sera retirée de vos annonces et de la marketplace, ainsi que des paniers des acheteurs à leur prochaine ouverture. Cette action est irréversible.","· WhatsApp":"· WhatsApp","· Deadline:":"· Échéance :","· Ref:":"· Réf. :","· Stock":"· Stock","Application received. Confirm your email, then sign in to browse your seller dashboard while an admin reviews your business.":"Demande reçue. Confirmez votre e-mail, puis connectez-vous pour consulter votre tableau de bord pendant l’examen de votre entreprise.","This account is not authorized to use this sign-in.":"Ce compte n’est pas autorisé à utiliser cette connexion."
});

const workflowFrenchTranslations=Object.freeze({
  "All sellers":"Tous les vendeurs",
  "Accounts":"Comptes",
  "Seller accounts":"Comptes vendeurs",
  "Pending review":"En attente d’examen",
  "Unknown":"Inconnu",
  "Loading…":"Chargement…",
  "Loading seller applications…":"Chargement des demandes vendeur…",
  "Retry":"Réessayer",
  "Search sellers":"Rechercher des vendeurs",
  "Search name, business, email":"Rechercher un nom, une entreprise ou un e-mail",
  "Filter sellers by status":"Filtrer les vendeurs par statut",
  "No sellers match these filters":"Aucun vendeur ne correspond à ces filtres",
  "Try another name or status.":"Essayez un autre nom ou statut.",
  "Name not provided":"Nom non renseigné",
  "Seller account":"Compte vendeur",
  "Business:":"Activité :",
  "Location:":"Lieu :",
  "Hide seller":"Masquer le vendeur",
  "Restore seller":"Réactiver le vendeur",
  "Remove seller":"Supprimer le vendeur",
  "Seller access removed. Their listings are no longer available to buyers; sales history is retained.":"L’accès vendeur a été supprimé. Les annonces sont retirées et l’historique des ventes est conservé.",
  "Remove seller access?":"Supprimer l’accès vendeur ?",
  "Commission management":"Gestion des commissions",
  "Commission agreements":"Accords de commission",
  "Create agreement":"Créer un accord",
  "Seller profile UUID":"Identifiant UUID du profil vendeur",
  "Percentage rate":"Taux en pourcentage",
  "Fixed amount":"Montant fixe",
  "Confirm payment":"Confirmer le paiement",
  "Payment method":"Mode de paiement",
  "Receipt/reference":"Reçu/référence",
  "Save payment":"Enregistrer le paiement",
  "No commission obligations yet.":"Aucune commission due pour le moment.",
  "No commissions recorded.":"Aucune commission enregistrée.",
  "Method not recorded":"Mode non renseigné",
  "No reference":"Aucune référence",
  "Due":"Échéance",
  "OVERDUE":"EN RETARD",
  "Request failed":"La requête a échoué.",
  "Supabase returned an error.":"Supabase a renvoyé une erreur.",
  "Grant administrative access to a trusted existing account. Seller profiles remain separate from administration access.":"Accordez des droits d’administration à un compte existant de confiance. Les profils vendeurs restent séparés des accès d’administration.",
  "Do buyers need an account?":"Les acheteurs doivent-ils créer un compte ?",
  "How do sellers reset a password?":"Comment un vendeur réinitialise-t-il son mot de passe ?",
  "Why do sellers need to confirm an email?":"Pourquoi les vendeurs doivent-ils confirmer leur adresse e-mail ?",
  "Seller account details such as your name, email address, and sign-in information.":"Informations du compte vendeur, notamment votre nom, votre adresse e-mail et vos données de connexion.",
  "To create and secure seller accounts and provide marketplace features.":"Créer et sécuriser les comptes vendeurs et fournir les fonctions de la marketplace.",
  "Buyers can browse the marketplace and send requests without an account. Only sellers have sign-in accounts.":"Les acheteurs peuvent consulter la marketplace et envoyer des demandes sans créer de compte. Seuls les vendeurs ont un compte de connexion.",
  "Sellers can update profile details available in their accounts.":"Les vendeurs peuvent mettre à jour les informations de profil de leur compte."
});

function readPreference(key,fallback,choices){
  try{const value=localStorage.getItem(key);return choices.includes(value)?value:fallback;}catch{return fallback;}
}

export function PreferencesProvider({children}){
  const [language,setLanguage]=useState(()=>readPreference('gmh-language','en',['en','fr']));
  const [mode,setMode]=useState('light');
  useEffect(()=>{document.documentElement.lang=language;document.documentElement.dataset.theme='forest';document.documentElement.dataset.mode=mode;try{localStorage.setItem('gmh-language',language);localStorage.setItem('gmh-mode',mode);localStorage.removeItem('gmh-theme');}catch{/* Preferences remain active until this page closes. */}},[language,mode]);
  useEffect(()=>{
    function translatedText(original){
      const trimmed=original.trim();
      const translated=language==='fr'?(workflowFrenchTranslations[trimmed]||extendedTranslations[trimmed]||uiTranslations[trimmed]||completeFrenchTranslations[trimmed]||remainingFrenchTranslations[trimmed]||trimmed):trimmed;
      return original.replace(trimmed,translated);
    }
    function translateNode(node){
      if(node.nodeType!==Node.TEXT_NODE||!node.nodeValue.trim())return;
      const current=node.nodeValue;
      const original=textLastValues.get(node)===current?textOriginals.get(node):current;
      textOriginals.set(node,original);
      const next=translatedText(original);
      textLastValues.set(node,next);
      if(current!==next)node.nodeValue=next;
    }
    function translateAttributes(element){
      for(const name of ['placeholder','aria-label','title']){
        const current=element.getAttribute(name);
        if(current===null||!current.trim())continue;
        let originalsForElement=attributeOriginals.get(element);
        if(!originalsForElement){originalsForElement=new Map();attributeOriginals.set(element,originalsForElement);}
        let lastForElement=attributeLastValues.get(element);
        if(!lastForElement){lastForElement=new Map();attributeLastValues.set(element,lastForElement);}
        const original=lastForElement.get(name)===current?originalsForElement.get(name):current;
        originalsForElement.set(name,original);
        const next=translatedText(original);
        lastForElement.set(name,next);
        if(current!==next)element.setAttribute(name,next);
      }
    }
    function scan(root){
      if(root.nodeType===Node.TEXT_NODE){translateNode(root);return;}
      if(root.nodeType===Node.ELEMENT_NODE)translateAttributes(root);
      const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT|NodeFilter.SHOW_ELEMENT);
      let node;while((node=walker.nextNode())){if(node.nodeType===Node.TEXT_NODE)translateNode(node);else translateAttributes(node);}
    }
    scan(document.body);
    const observer=new MutationObserver(records=>records.forEach(record=>{
      if(record.type==='characterData')scan(record.target);
      if(record.type==='attributes')scan(record.target);
      record.addedNodes?.forEach(scan);
    }));
    observer.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['placeholder','aria-label','title']});
    return ()=>observer.disconnect();
  },[language]);
  const value=useMemo(()=>({language,setLanguage,mode,setMode}),[language,mode]);
  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(){
  const context=useContext(PreferencesContext);
  if(!context)throw new Error('usePreferences must be used inside PreferencesProvider');
  return context;
}
