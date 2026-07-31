import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import { Loader2, Plus, Pencil, Trash2 } from "lucide-react";
import { money } from "@/lib/format";
import { useSession } from "@/lib/session";

export const Route = createFileRoute("/_authenticated/tests")({
  component: TestsPage,
  head: () => ({ meta: [{ title: "Tests — Kanti Diagnostic Centre" }] }),
});

interface Test {
  id: string;
  test_name: string;
  price: number;
  description: string;
  allow_discount: boolean;
  status: string;
}

function TestsPage() {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Test | null>(null);
  const [delTarget, setDelTarget] = useState<Test | null>(null);

  const { data = [], isLoading } = useQuery({
    queryKey: ["tests"],
    queryFn: async () => {
      const { data, error } = await supabase.from("tests").select("*").order("test_name");
      if (error) throw error;
      return data as Test[];
    },
  });

  const save = useMutation({
    mutationFn: async (t: Partial<Test> & { id?: string }) => {
      if (t.id) {
        const { error } = await supabase.from("tests").update(t).eq("id", t.id);
        if (error) throw error;
      } else {
        const { error } = await supabase.from("tests").insert(t as never);
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Saved");
      qc.invalidateQueries({ queryKey: ["tests"] });
      setOpen(false);
      setEditing(null);
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("tests").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["tests"] });
      setDelTarget(null);
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (session?.role !== "super_admin")
    return <div className="p-8 text-sm text-muted-foreground">Admins only.</div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Test Catalog</CardTitle>
          <Button
            onClick={() => {
              setEditing(null);
              setOpen(true);
            }}
          >
            <Plus className="h-4 w-4 mr-1" /> Add Test
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Price</TableHead>
                <TableHead>Discount</TableHead>
                <TableHead>Status</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {isLoading && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-6">
                    <Loader2 className="h-4 w-4 animate-spin inline" />
                  </TableCell>
                </TableRow>
              )}
              {data.map((t) => (
                <TableRow key={t.id}>
                  <TableCell className="font-medium">{t.test_name}</TableCell>
                  <TableCell className="text-xs text-muted-foreground max-w-md truncate">
                    {t.description}
                  </TableCell>
                  <TableCell className="text-right tabular-nums">{money(t.price)}</TableCell>
                  <TableCell>{t.allow_discount ? "Yes" : "No"}</TableCell>
                  <TableCell>
                    <span
                      className={
                        "text-xs px-2 py-0.5 rounded-full " +
                        (t.status === "active"
                          ? "bg-success/15 text-success"
                          : "bg-muted text-muted-foreground")
                      }
                    >
                      {t.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      onClick={() => {
                        setEditing(t);
                        setOpen(true);
                      }}
                    >
                      <Pencil className="h-4 w-4" />
                    </Button>
                    <Button size="icon" variant="ghost" onClick={() => setDelTarget(t)}>
                      <Trash2 className="h-4 w-4 text-destructive" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing ? "Edit test" : "Add test"}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              save.mutate({
                id: editing?.id,
                test_name: String(f.get("test_name") || "").trim(),
                price: parseFloat(String(f.get("price") || "0")),
                description: String(f.get("description") || ""),
                allow_discount: f.get("allow_discount") === "on",
                status: f.get("status") === "on" ? "active" : "inactive",
              });
            }}
          >
            <div className="space-y-1">
              <Label>Name</Label>
              <Input name="test_name" required defaultValue={editing?.test_name ?? ""} />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <Label>Price</Label>
                <Input
                  name="price"
                  type="number"
                  min={0}
                  step="0.01"
                  required
                  defaultValue={editing?.price ?? 0}
                />
              </div>
              <div className="flex items-center gap-2 pt-6">
                <Switch
                  id="ad"
                  name="allow_discount"
                  defaultChecked={editing?.allow_discount ?? true}
                />
                <Label htmlFor="ad">Allow discount</Label>
              </div>
            </div>
            <div className="space-y-1">
              <Label>Description</Label>
              <Textarea name="description" defaultValue={editing?.description ?? ""} />
            </div>
            <div className="flex items-center gap-2">
              <Switch
                id="st"
                name="status"
                defaultChecked={editing ? editing.status === "active" : true}
              />
              <Label htmlFor="st">Active</Label>
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={save.isPending}>
                {save.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <AlertDialog open={!!delTarget} onOpenChange={(o) => !o && setDelTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete "{delTarget?.test_name}"?</AlertDialogTitle>
            <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={() => delTarget && del.mutate(delTarget.id)}>
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
