import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { toast } from "sonner";
import { Loader2, Plus, KeyRound, UserX, UserCheck, Trash2 } from "lucide-react";
import { shortDate } from "@/lib/format";
import { useSession } from "@/lib/session";
import {
  listReceptionists,
  createReceptionist,
  resetReceptionistPassword,
  setReceptionistStatus,
  deleteReceptionist,
} from "@/lib/receptionists.functions";

export const Route = createFileRoute("/_authenticated/receptionists")({
  component: ReceptionistsPage,
  head: () => ({ meta: [{ title: "Receptionists — Kanti Diagnostic Centre" }] }),
});

function ReceptionistsPage() {
  const { data: session } = useSession();
  const qc = useQueryClient();
  const list = useServerFn(listReceptionists);
  const create = useServerFn(createReceptionist);
  const reset = useServerFn(resetReceptionistPassword);
  const setStatus = useServerFn(setReceptionistStatus);
  const del = useServerFn(deleteReceptionist);

  const [open, setOpen] = useState(false);
  const [resetTarget, setResetTarget] = useState<{ id: string; email: string } | null>(null);

  const { data = [], isLoading } = useQuery({
    queryKey: ["receptionists"],
    enabled: session?.role === "super_admin",
    queryFn: () => list(),
  });

  const createM = useMutation({
    mutationFn: (d: { name: string; email: string; password: string }) => create({ data: d }),
    onSuccess: () => {
      toast.success("Account created");
      qc.invalidateQueries({ queryKey: ["receptionists"] });
      setOpen(false);
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const resetM = useMutation({
    mutationFn: (d: { userId: string; password: string }) => reset({ data: d }),
    onSuccess: () => {
      toast.success("Password reset");
      setResetTarget(null);
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const statusM = useMutation({
    mutationFn: (d: { userId: string; status: "active" | "inactive" }) => setStatus({ data: d }),
    onSuccess: () => {
      toast.success("Updated");
      qc.invalidateQueries({ queryKey: ["receptionists"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });
  const delM = useMutation({
    mutationFn: (userId: string) => del({ data: { userId } }),
    onSuccess: () => {
      toast.success("Deleted");
      qc.invalidateQueries({ queryKey: ["receptionists"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  if (session?.role !== "super_admin")
    return <div className="p-8 text-sm text-muted-foreground">Admins only.</div>;

  return (
    <div className="p-4 md:p-6 space-y-4">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle>Staff Accounts</CardTitle>
          <Button onClick={() => setOpen(true)}>
            <Plus className="h-4 w-4 mr-1" /> Add Receptionist
          </Button>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Email</TableHead>
                <TableHead>Role</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Created</TableHead>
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
              {data.map((u) => (
                <TableRow key={u.id}>
                  <TableCell className="font-medium">{u.name}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <span className="text-xs uppercase tracking-wide">
                      {u.role === "super_admin" ? "Super Admin" : "Receptionist"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span
                      className={
                        "text-xs px-2 py-0.5 rounded-full " +
                        (u.status === "active"
                          ? "bg-success/15 text-success"
                          : "bg-muted text-muted-foreground")
                      }
                    >
                      {u.status}
                    </span>
                  </TableCell>
                  <TableCell className="text-xs">{shortDate(u.created_at)}</TableCell>
                  <TableCell className="text-right">
                    <Button
                      size="icon"
                      variant="ghost"
                      title="Reset password"
                      onClick={() => setResetTarget({ id: u.id, email: u.email })}
                    >
                      <KeyRound className="h-4 w-4" />
                    </Button>
                    {u.status === "active" ? (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Deactivate"
                        onClick={() => statusM.mutate({ userId: u.id, status: "inactive" })}
                      >
                        <UserX className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Activate"
                        onClick={() => statusM.mutate({ userId: u.id, status: "active" })}
                      >
                        <UserCheck className="h-4 w-4" />
                      </Button>
                    )}
                    {u.id !== session?.user?.id && u.role !== "super_admin" && (
                      <Button
                        size="icon"
                        variant="ghost"
                        title="Delete"
                        onClick={() => confirm(`Delete ${u.email}?`) && delM.mutate(u.id)}
                      >
                        <Trash2 className="h-4 w-4 text-destructive" />
                      </Button>
                    )}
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
            <DialogTitle>Create receptionist</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              createM.mutate({
                name: String(f.get("name") || ""),
                email: String(f.get("email") || ""),
                password: String(f.get("password") || ""),
              });
            }}
          >
            <div className="space-y-1">
              <Label>Name</Label>
              <Input name="name" required />
            </div>
            <div className="space-y-1">
              <Label>Email</Label>
              <Input name="email" type="email" required />
            </div>
            <div className="space-y-1">
              <Label>Password</Label>
              <Input name="password" type="password" required minLength={6} />
            </div>
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" disabled={createM.isPending}>
                {createM.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Create
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={!!resetTarget} onOpenChange={(o) => !o && setResetTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Reset password — {resetTarget?.email}</DialogTitle>
          </DialogHeader>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              const f = new FormData(e.currentTarget);
              if (!resetTarget) return;
              resetM.mutate({ userId: resetTarget.id, password: String(f.get("password") || "") });
            }}
          >
            <div className="space-y-1">
              <Label>New password</Label>
              <Input name="password" type="password" required minLength={6} />
            </div>
            <DialogFooter>
              <Button variant="outline" type="button" onClick={() => setResetTarget(null)}>
                Cancel
              </Button>
              <Button type="submit" disabled={resetM.isPending}>
                {resetM.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}Reset
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
