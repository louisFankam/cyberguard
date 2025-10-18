import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Switch } from "@/components/ui/switch";
import { InsertScan, OwaspVulnerability } from "@shared/schema";
import { Globe, Layers, Shield, Settings, Play, X } from "lucide-react";
import { Link } from "wouter";

const scanFormSchema = z.object({
  url: z.string()
    .min(1, "L'URL est requise")
    .regex(/^https?:\/\//, "L'URL doit commencer par http:// ou https://")
    .refine(
      (url) => {
        try {
          const urlObj = new URL(url);
          return ['http:', 'https:'].includes(urlObj.protocol) &&
                 urlObj.hostname.length > 0;
        } catch {
          return false;
        }
      },
      "Veuillez entrer une URL valide (ex: https://example.com)"
    )
    .refine(
      (url) => {
        const blockedDomains = ['localhost', '127.0.0.1', '0.0.0.0', '::1'];
        try {
          const urlObj = new URL(url);
          return !blockedDomains.includes(urlObj.hostname);
        } catch {
          return false;
        }
      },
      "L'analyse de localhost n'est pas autorisée. Veuillez utiliser une URL publique."
    ),
  name: z.string()
    .max(100, "Le nom de l'analyse doit contenir moins de 100 caractères")
    .optional(),
  depth: z.enum(["quick", "standard", "deep"]).default("standard"),
  vulnerabilities: z.array(z.string()).min(1, "Sélectionnez au moins une vulnérabilité à analyser"),
  followRedirects: z.boolean().default(true),
  checkSubdomains: z.boolean().default(false),
  checkSSL: z.boolean().default(true),
});

type ScanFormData = z.infer<typeof scanFormSchema>;

interface ScanFormProps {
  onSubmit: (data: InsertScan) => Promise<void>;
  isLoading: boolean;
  owaspVulnerabilities: OwaspVulnerability[];
}

export default function ScanForm({ onSubmit, isLoading, owaspVulnerabilities }: ScanFormProps) {
  const form = useForm<ScanFormData>({
    resolver: zodResolver(scanFormSchema),
    defaultValues: {
      url: "",
      name: "",
      depth: "standard",
      vulnerabilities: ["A03"], // Par défaut, seule l'injection est sélectionnée
      followRedirects: true,
      checkSubdomains: false,
      checkSSL: true,
    },
  });

  const handleSubmit = async (data: ScanFormData) => {
    await onSubmit({
      url: data.url,
      name: data.name || undefined,
      depth: data.depth,
      vulnerabilities: data.vulnerabilities,
      followRedirects: data.followRedirects,
      checkSubdomains: data.checkSubdomains,
      checkSSL: data.checkSSL,
    });
  };

  const toggleAllVulnerabilities = () => {
    const currentVulns = form.getValues("vulnerabilities");
    const allVulns = owaspVulnerabilities.map(v => v.id);
    
    if (currentVulns.length === allVulns.length) {
      form.setValue("vulnerabilities", []);
    } else {
      form.setValue("vulnerabilities", allVulns);
    }
  };

  const depthOptions = [
    {
      value: "quick",
      title: "Analyse Rapide",
      description: "~2 minutes • Vérification de surface",
      icon: "⚡",
    },
    {
      value: "standard",
      title: "Analyse Standard",
      description: "~5 minutes • Profondeur recommandée",
      icon: "🎯",
    },
    {
      value: "deep",
      title: "Analyse Approfondie",
      description: "~15 minutes • Analyse complète",
      icon: "🔍",
    },
  ];

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Shield className="h-5 w-5 text-primary" />
          <span>Configuration de l'Analyse de Sécurité</span>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
            {/* Target URL Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center space-x-2">
                <Globe className="h-5 w-5 text-primary" />
                <span>Site Web Cible</span>
              </h3>
              
              <div className="grid gap-4">
                <FormField
                  control={form.control}
                  name="url"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>URL du Site Web</FormLabel>
                      <FormControl>
                        <div className="relative">
                          <Globe className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input 
                            {...field} 
                            placeholder="https://example.com"
                            className="pl-10"
                            data-testid="input-scan-url"
                          />
                        </div>
                      </FormControl>
                      <p className="text-xs text-muted-foreground">
                        Entrez l'URL complète y compris https://
                      </p>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>
                        Nom de l'Analyse <span className="text-muted-foreground text-xs">(Optionnel)</span>
                      </FormLabel>
                      <FormControl>
                        <Input 
                          {...field} 
                          placeholder="Production Site - Jan 2024"
                          data-testid="input-scan-name"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Scan Depth Section */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center space-x-2">
                <Layers className="h-5 w-5 text-primary" />
                <span>Profondeur d'Analyse</span>
              </h3>
              
              <FormField
                control={form.control}
                name="depth"
                render={({ field }) => (
                  <FormItem className="space-y-3">
                    <FormControl>
                      <RadioGroup
                        onValueChange={field.onChange}
                        defaultValue={field.value}
                        className="grid sm:grid-cols-3 gap-4"
                      >
                        {depthOptions.map((option) => (
                          <div key={option.value}>
                            <RadioGroupItem 
                              value={option.value} 
                              id={option.value}
                              className="peer sr-only"
                              data-testid={`radio-depth-${option.value}`}
                            />
                            <label
                              htmlFor={option.value}
                              className="flex flex-col p-4 border border-border rounded-lg cursor-pointer hover:border-primary peer-checked:border-primary peer-checked:bg-primary/5 transition-colors"
                            >
                              <div className="text-2xl mb-2">{option.icon}</div>
                              <div className="font-semibold mb-1">{option.title}</div>
                              <div className="text-xs text-muted-foreground">{option.description}</div>
                            </label>
                          </div>
                        ))}
                      </RadioGroup>
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* OWASP Vulnerabilities Section */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-semibold flex items-center space-x-2">
                  <Shield className="h-5 w-5 text-primary" />
                  <span>OWASP Top 10 Vulnerabilities</span>
                </h3>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={toggleAllVulnerabilities}
                  data-testid="button-toggle-all-vulnerabilities"
                >
                  {form.watch("vulnerabilities").length === owaspVulnerabilities.length ? "Tout Désélectionner" : "Tout Sélectionner"}
                </Button>
              </div>
              
              <FormField
                control={form.control}
                name="vulnerabilities"
                render={() => (
                  <FormItem>
                    <div className="grid sm:grid-cols-2 gap-3">
                      {owaspVulnerabilities.map((vulnerability) => (
                        <FormField
                          key={vulnerability.id}
                          control={form.control}
                          name="vulnerabilities"
                          render={({ field }) => {
                            return (
                              <FormItem
                                key={vulnerability.id}
                                className="flex flex-row items-start space-x-3 space-y-0"
                              >
                                <div className="flex items-start p-3 bg-card border border-border rounded-lg hover:border-primary transition-colors flex-1">
                                  <FormControl>
                                    <Checkbox
                                      checked={field.value?.includes(vulnerability.id)}
                                      onCheckedChange={(checked) => {
                                        return checked
                                          ? field.onChange([...field.value, vulnerability.id])
                                          : field.onChange(
                                              field.value?.filter(
                                                (value) => value !== vulnerability.id
                                              )
                                            )
                                      }}
                                      className="mt-1 mr-3"
                                      data-testid={`checkbox-vuln-${vulnerability.id}`}
                                    />
                                  </FormControl>
                                  <div className="flex-1">
                                    <div className="font-medium text-sm">
                                      {vulnerability.id}: {vulnerability.name}
                                    </div>
                                    <div className="text-xs text-muted-foreground mt-1">
                                      {vulnerability.description}
                                    </div>
                                  </div>
                                </div>
                              </FormItem>
                            )
                          }}
                        />
                      ))}
                    </div>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            {/* Advanced Options */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold flex items-center space-x-2">
                <Settings className="h-5 w-5 text-primary" />
                <span>Options Avancées</span>
              </h3>
              
              <div className="space-y-4">
                <FormField
                  control={form.control}
                  name="followRedirects"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between p-4 bg-card border border-border rounded-lg">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Suivre les Redirections</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Suivre les redirections HTTP pendant l'analyse
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-follow-redirects"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="checkSubdomains"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between p-4 bg-card border border-border rounded-lg">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Analyser les Sous-domaines</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Inclure les sous-domaines découverts dans l'analyse
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-check-subdomains"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
                
                <FormField
                  control={form.control}
                  name="checkSSL"
                  render={({ field }) => (
                    <FormItem className="flex flex-row items-center justify-between p-4 bg-card border border-border rounded-lg">
                      <div className="space-y-0.5">
                        <FormLabel className="text-base">Vérifier SSL/TLS</FormLabel>
                        <div className="text-sm text-muted-foreground">
                          Valider les certificats et configuration SSL
                        </div>
                      </div>
                      <FormControl>
                        <Switch
                          checked={field.value}
                          onCheckedChange={field.onChange}
                          data-testid="switch-check-ssl"
                        />
                      </FormControl>
                    </FormItem>
                  )}
                />
              </div>
            </div>

            {/* Action Buttons */}
            <div className="flex flex-col sm:flex-row gap-4 pt-4 border-t border-border">
              <Button 
                type="submit" 
                className="flex-1 glow-orange"
                disabled={isLoading}
                data-testid="button-start-scan"
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin mr-2" />
                    Démarrage de l'Analyse...
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 mr-2" />
                    Lancer l'Analyse
                  </>
                )}
              </Button>
              <Link href="/dashboard">
                <a className="sm:w-40">
                  <Button 
                    type="button" 
                    variant="outline"
                    className="w-full"
                    disabled={isLoading}
                    data-testid="button-cancel"
                  >
                    <X className="h-4 w-4 mr-2" />
                    Annuler
                  </Button>
                </a>
              </Link>
            </div>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
