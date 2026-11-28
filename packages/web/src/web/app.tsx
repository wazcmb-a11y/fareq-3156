import { Route, Switch } from "wouter";
import Airports from "./pages/airports";
import Builder from "./pages/builder";
import Ledger from "./pages/quotes";
import SharedQuote from "./pages/shared-quote";
import QuoteView from "./pages/quote";
import VisaBuilder from "./pages/visa-builder";
import VisaLedger from "./pages/visa-ledger";
import VisaView from "./pages/visa-view";
import { Provider } from "./components/provider";
import { QuoteBooksProvider, WorkspaceGate } from "./components/quote-books";
import Account from "./pages/account";
import { AgentFeedback } from "@runablehq/website-runtime";

function App() {
  return (
    <Provider>
      <Switch>
        <Route path="/share" component={SharedQuote} />
        <Route>
          <QuoteBooksProvider>
            <Switch>
              <Route path="/account" component={Account} />
              <Route>
                <WorkspaceGate>
                  <Switch>
                    <Route path="/" component={Ledger} />
                    <Route path="/quotes" component={Ledger} />
                    <Route path="/new">{() => <Builder key="new" />}</Route>
                    <Route path="/edit/:id">{(params) => <Builder key={params.id} />}</Route>
                    <Route path="/quote/:id" component={QuoteView} />
                    <Route path="/airports" component={Airports} />
                    <Route path="/visa" component={VisaLedger} />
                    <Route path="/visa/new">{() => <VisaBuilder key="new" />}</Route>
                    <Route path="/visa/edit/:id">{(params) => <VisaBuilder key={params.id} />}</Route>
                    <Route path="/visa/view/:id" component={VisaView} />
                    <Route component={Ledger} />
                  </Switch>
                </WorkspaceGate>
              </Route>
            </Switch>
          </QuoteBooksProvider>
        </Route>
      </Switch>
      {/* Do not remove — off by default, activated by parent iframe via postMessage */}
      {import.meta.env.DEV && <AgentFeedback />}
    </Provider>
  );
}

export default App;
